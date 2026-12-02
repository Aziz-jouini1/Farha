import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { extractReceiptWithLocalOcr } from './localOcr.ts';

export interface GeminiReceiptExtraction {
  foundDonationLine: boolean;
  amountDt: number;
  ticketNumber: string;
  matchedLine: string;
  isBlurry: boolean;
}

function hasConfiguredGeminiKey(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientError(err: unknown): boolean {
  const anyErr = err as { status?: number; message?: string };
  const status = anyErr?.status;
  const msg = (anyErr?.message || '').toUpperCase();
  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('HIGH DEMAND') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

async function callModelOnce(
  ai: GoogleGenAI,
  model: string,
  base64Data: string,
  mimeType: string,
  prompt: string,
  useLowThinking: boolean
) {
  return ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: prompt,
        },
      ],
    },
    config: {
      ...(useLowThinking
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foundDonationLine: {
            type: Type.BOOLEAN,
            description:
              'Whether one or more voluntary SOS/checkout donation lines are present on the receipt.',
          },
          amountDt: {
            type: Type.NUMBER,
            description:
              'Total donation amount in Tunisian Dinars (DT), summing all matching donation lines, or 0 if not found.',
          },
          ticketNumber: {
            type: Type.STRING,
            description:
              'Visible ticket, receipt, or transaction reference number, or empty string.',
          },
          matchedLine: {
            type: Type.STRING,
            description: 'Matched donation line text snippet, or empty string.',
          },
          isBlurry: {
            type: Type.BOOLEAN,
            description: 'True only if the receipt text is too blurry/illegible to read.',
          },
        },
        required: [
          'foundDonationLine',
          'amountDt',
          'ticketNumber',
          'matchedLine',
          'isBlurry',
        ],
      },
    },
  });
}

export async function extractReceiptWithGemini(
  base64Data: string,
  mimeType: string
): Promise<GeminiReceiptExtraction> {
  const ai = getGeminiClient();

  const prompt = [
    'You are reading a Tunisian supermarket checkout receipt (photo or PDF).',
    'Look for ANY voluntary checkout donation line. It is NOT necessary for the receipt to show the full phrase "DON VOLONTAIRE SOS" — cash registers often truncate or abbreviate the label.',
    'Match ANY partial, truncated, or full donation label, including:',
    '- "DON VOLONTAIRE SOS", "DON VOLONTAIRE", "DON VOLONTAI", "DON VOLONT", "DON VOLON", "DON VOL"',
    '- "VOLONTAIRE", "VOLONTAI", "DON SOS", "SOS DON", "SOS", "DONATION", or standalone "DON" (when it is a line item with a dinar amount)',
    'Do NOT count regular grocery items (e.g. bags/SAC DE CAISS, juice/JUS, chips, timbre/TIMBRE), subtotals, TOTAL, or payment lines (ESPECES, CARTE).',
    'Important rules:',
    '1. Tunisian receipts format dinars with 3 decimals (millimes): "1,000" or "1.000" means 1 DT; "2,000" means 2 DT; "5,000" means 5 DT.',
    '2. Receipts often have columns: [Qty] [Label] [Unit Price] [Line Total], e.g. "1 DON VOLONTAI 1.000 1.000". Always use ONLY the Line Total (rightmost amount) of each actual donation line, never numbers from other rows (such as 3.738, 13.538, or item counts). If MULTIPLE donation lines appear (e.g. 3 separate lines of 1.000), SUM ALL of their line totals into amountDt (for example, 1 line of 1.000 = 1; 3 lines of 1.000 = 3).',
    '3. ticketNumber: extract the visible ticket/receipt number (e.g. "Ticket No 32817", "Ticket N° 03817", or date/time reference), or "" if not visible.',
    '4. foundDonationLine: true if at least one voluntary donation line (partial or full, e.g. DON VOLONTAI, DON VOL, DON SOS, DON) is present.',
    '5. matchedLine: copy the exact matched donation line(s) verbatim (joined with " / " if multiple), or "" if not found.',
    '6. isBlurry: true ONLY if the receipt text is genuinely unreadable.',
    'Do NOT judge whether the receipt looks authentic; simply extract the text and sum the donation lines.',
  ].join('\n');

  const schedule: Array<{ model: string; useLowThinking: boolean; waitAfterMs: number }> = [
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, waitAfterMs: 500 },
    { model: 'gemini-4-hydrogen', useLowThinking: true, waitAfterMs: 900 },
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, waitAfterMs: 0 },
  ];

  let response;
  let lastErr: unknown;

  for (const step of schedule) {
    try {
      response = await callModelOnce(
        ai,
        step.model,
        base64Data,
        mimeType,
        prompt,
        step.useLowThinking
      );
      break;
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || step.waitAfterMs === 0) {
        throw err;
      }
      await sleep(step.waitAfterMs);
    }
  }

  if (!response) {
    throw lastErr ?? new Error('GEMINI_EMPTY_RESPONSE');
  }

  const rawText = (response.text ?? '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  if (!rawText) {
    return {
      foundDonationLine: false,
      amountDt: 0,
      ticketNumber: '',
      matchedLine: '',
      isBlurry: true,
    };
  }

  const parsed = JSON.parse(rawText) as Partial<GeminiReceiptExtraction>;
  const safeAmount =
    typeof parsed.amountDt === 'number' && Number.isFinite(parsed.amountDt) && parsed.amountDt > 0
      ? Math.round(parsed.amountDt)
      : 0;

  return {
    foundDonationLine: Boolean(parsed.foundDonationLine),
    amountDt: safeAmount,
    ticketNumber: typeof parsed.ticketNumber === 'string' ? parsed.ticketNumber.trim() : '',
    matchedLine: typeof parsed.matchedLine === 'string' ? parsed.matchedLine.trim() : '',
    isBlurry: Boolean(parsed.isBlurry),
  };
}

export async function extractReceiptHybrid(
  buffer: Buffer,
  base64Data: string,
  mimeType: string
): Promise<GeminiReceiptExtraction> {
  // Fast native text extraction for digital PDFs first
  if (mimeType === 'application/pdf') {
    try {
      const pdfResult = await extractReceiptWithLocalOcr(buffer, mimeType);
      if (pdfResult.foundDonationLine && pdfResult.amountDt >= 1) {
        return pdfResult;
      }
      if (!pdfResult.isBlurry && !hasConfiguredGeminiKey()) {
        return pdfResult;
      }
    } catch {
      // Scanned PDF or unsupported PDF text layer -> fall through to Gemini Vision
    }
  }

  let geminiResult: GeminiReceiptExtraction | null = null;
  if (hasConfiguredGeminiKey()) {
    try {
      geminiResult = await extractReceiptWithGemini(base64Data, mimeType);
      if (geminiResult.foundDonationLine && geminiResult.amountDt >= 1) {
        return geminiResult;
      }
    } catch {
      // Gemini unavailable, throttled, or failed -> fall back seamlessly to local OCR
    }
  }

  const localResult = await extractReceiptWithLocalOcr(buffer, mimeType);
  if (localResult.foundDonationLine && localResult.amountDt >= 1) {
    return localResult;
  }

  return geminiResult && !geminiResult.isBlurry ? geminiResult : localResult;
}
