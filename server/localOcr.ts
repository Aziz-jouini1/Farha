import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import sharp from 'sharp';
import { createWorker, PSM, type Worker } from 'tesseract.js';
import type { GeminiReceiptExtraction } from './gemini.ts';

const TESSERACT_CACHE_DIR = path.resolve(process.cwd(), '.tesseract-cache');

let workerPromise: Promise<Worker> | null = null;
let workerQueue: Promise<unknown> = Promise.resolve();

// Configure PDF.js worker path deterministically for Node.js ESM
const pdfWorkerPath = path.resolve(
  process.cwd(),
  'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs'
);
if (fs.existsSync(pdfWorkerPath)) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(pdfWorkerPath).href;
}

async function getOcrWorker(): Promise<Worker> {
  if (!workerPromise) {
    if (!fs.existsSync(TESSERACT_CACHE_DIR)) {
      fs.mkdirSync(TESSERACT_CACHE_DIR, { recursive: true });
    }
    workerPromise = createWorker(['fra', 'eng'], 1, {
      cachePath: TESSERACT_CACHE_DIR,
      logger: () => {},
    }).catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

function normalizeOcrNumericNoise(segment: string): string {
  return segment
    // OCR often reads "1.000" as "l.000", "I.000", "1/000", "1.OOO", or "1.00O"
    .replace(/\b[lI|]([.,\/][0O]{2,3})\b/g, '1$1')
    .replace(/\b(\d{1,3})\s*\/\s*([0O]{2,3})\b/gi, (_, whole: string, dec: string) => {
      return `${whole}.${dec.replace(/O/gi, '0')}`;
    })
    .replace(/(\d)[.,]([0O]{2,3})\b/gi, (_, whole: string, dec: string) => {
      return `${whole}.${dec.replace(/O/gi, '0')}`;
    })
    // OCR sometimes loses the decimal dot between whole dinars and 3 zero millimes: "1 000"
    .replace(/\b([1-9]\d?)\s+000\b/g, '$1.000');
}

function parseDinarAmountToken(token: string): number {
  const cleaned = token.replace(/\s+/g, '').replace(',', '.');
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num <= 0) return 0;

  // Thermal receipts sometimes lose the dot in "1.000" -> OCR reads "1000" millimes
  if (!cleaned.includes('.') && num >= 1000 && num <= 50000 && num % 1000 === 0) {
    return num / 1000;
  }

  return num;
}

// Match real Tunisian POS checkout donation labels, including MG's truncated "DON VOLONTAI"
const DONATION_LINE_PATTERNS: RegExp[] = [
  /\b(?:DON|D0N|BON|DOM)\s+V[O0]L[O0]NT[A-Z0-9]{0,7}(?:\s+S[O0]S)?\b/i,
  /\b(?:DON|D0N|DONATION)\s+(?:POUR\s+|AUX\s+)?(?:VILLAGES?\s+D['’]?\s*ENFANTS\s+)?S[O0]S\b/i,
  /\bS[O0]S\s+(?:DON|DONATION)\b/i,
];

function findDonationLabelMatch(line: string): RegExpMatchArray | null {
  for (const pattern of DONATION_LINE_PATTERNS) {
    const m = line.match(pattern);
    if (m) return m;
  }
  return null;
}

/**
 * Parse extracted receipt text for voluntary SOS / checkout donation lines
 * (such as "DON VOLONTAIRE SOS", "DON VOLONTAIRE", and MG's truncated "DON VOLONTAI").
 */
export function parseReceiptText(rawText: string): GeminiReceiptExtraction {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const alnumCount = rawText.replace(/[^A-Za-z0-9]/g, '').length;
  if (alnumCount < 8 || lines.length === 0) {
    return {
      foundDonationLine: false,
      amountDt: 0,
      ticketNumber: '',
      matchedLine: '',
      isBlurry: true,
    };
  }

  // Extract ticket / receipt number if visible (or date+time transaction fingerprint)
  let ticketNumber = '';
  const ticketPatterns = [
    /\bT[I1l]CKET\s*(?:N[°oº0]?|NO|#)?\s*[:.\-]?\s*([A-Z0-9\-/]{3,20})/i,
    /\b(?:RE[CÇ]U|FACTURE)\s*(?:N[°oº0]?|NO|#)?\s*[:.\-]?\s*([A-Z0-9\-/]{3,20})/i,
    /\bCA[I1l]SS[I1l]ER\s+[A-Z0-9]+\s+T[I1l]CKET\s*(?:N[°oº0]?|NO)?\s*[:.\-]?\s*([A-Z0-9\-/]{3,20})/i,
    /\b(\d{2}\/\d{2}\/\d{4}\s*[/\-]\s*\d{2}:\d{2}:\d{2})\b/,
  ];
  for (const pattern of ticketPatterns) {
    const match = rawText.match(pattern);
    if (match?.[1]) {
      ticketNumber = match[1].trim();
      break;
    }
  }

  const matchedSnippets: string[] = [];
  let totalDt = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const match = findDonationLabelMatch(line);
    if (!match || match.index === undefined) continue;

    // Leading quantity before label, e.g. "2 DON VOLONTAI 1.000 2.000" or "1 DON VOLONTAIRE SOS 1,000"
    const beforeLabel = line.slice(0, match.index).trim();
    const qtyMatch = beforeLabel.match(/(?:^|\s)([1-9]\d?)\s*[x×*]?\s*$/i);
    const leadingQty = qtyMatch ? Number.parseInt(qtyMatch[1], 10) : 1;

    // Normalize OCR noise in amounts after the donation label
    const rawAfterLabel = line.slice(match.index + match[0].length).trim();
    const afterLabel = normalizeOcrNumericNoise(rawAfterLabel);
    let snippet = line;

    const amountRegex = /(\d{1,5}(?:[.,]\d{1,3})?)\s*(?:DT|TND)?/gi;
    let numericTokens = [...afterLabel.matchAll(amountRegex)]
      .map((m) => parseDinarAmountToken(m[1]))
      .filter((n) => n >= 1 && n <= 1000);

    // If price wrapped onto the immediate next line
    if (numericTokens.length === 0 && idx + 1 < lines.length) {
      const nextLine = normalizeOcrNumericNoise(lines[idx + 1]);
      if (/^\s*\d{1,5}(?:[.,]\d{1,3})?\s*(?:DT|TND)?(?:\s+\d{1,5}(?:[.,]\d{1,3})?)?\s*$/i.test(nextLine)) {
        const nextAmounts = [...nextLine.matchAll(amountRegex)]
          .map((m) => parseDinarAmountToken(m[1]))
          .filter((n) => n >= 1 && n <= 1000);
        if (nextAmounts.length > 0) {
          numericTokens = nextAmounts;
          snippet = `${line} ${lines[idx + 1]}`;
        }
      }
    }

    if (numericTokens.length === 0) {
      // Skip noise lines that have no readable dinar value
      continue;
    }

    const cleanSnippet = snippet
      .replace(/^[^A-Za-z0-9]+/, '')
      .replace(/[^A-Za-z0-9.,DTdt]+$/, '')
      .trim();
    matchedSnippets.push(cleanSnippet || snippet);

    if (numericTokens.length >= 2) {
      // Columns like [Unit Price] [Line Total] -> take rightmost line total
      totalDt += Math.round(numericTokens[numericTokens.length - 1]);
    } else {
      const singleAmount = numericTokens[0];
      const computed =
        leadingQty > 1 && singleAmount === 1 ? leadingQty * singleAmount : singleAmount;
      totalDt += Math.round(computed);
    }
  }

  if (matchedSnippets.length === 0 || totalDt < 1) {
    return {
      foundDonationLine: false,
      amountDt: 0,
      ticketNumber,
      matchedLine: '',
      isBlurry: false,
    };
  }

  return {
    foundDonationLine: true,
    amountDt: totalDt,
    ticketNumber,
    matchedLine: matchedSnippets.join(' / ').slice(0, 180),
    isBlurry: false,
  };
}

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useWorkerFetch: false,
    useSystemFonts: true,
  });

  const pdfDoc = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Bucket items into lines by rounded Y coordinate so columns stay on the same line
    const rows = new Map<number, Array<{ x: number; str: string }>>();
    for (const item of textContent.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
      const x = Number(transform[4]) || 0;
      const y = Math.round((Number(transform[5]) || 0) / 4) * 4;
      const existing = rows.get(y) ?? [];
      existing.push({ x, str: item.str });
      rows.set(y, existing);
    }

    const sortedRows = [...rows.entries()].sort((a, b) => b[0] - a[0]);
    const lines = sortedRows.map(([, items]) =>
      items
        .sort((a, b) => a.x - b.x)
        .map((i) => i.str.trim())
        .join(' ')
    );
    pageTexts.push(lines.join('\n'));
  }

  return pageTexts.join('\n');
}

async function recognizeBufferWithPsm(buffer: Buffer, psm: PSM): Promise<string> {
  const run = workerQueue.then(async () => {
    const worker = await getOcrWorker();
    await worker.setParameters({ tessedit_pageseg_mode: psm });
    const result = await worker.recognize(buffer);
    return result.data.text || '';
  });
  // Ensure queue keeps advancing even on failure
  workerQueue = run.catch(() => {});
  return run;
}

export async function extractTextFromImage(buffer: Buffer): Promise<string> {
  return recognizeBufferWithPsm(buffer, PSM.AUTO);
}

async function buildPreprocessedVariants(
  buffer: Buffer
): Promise<Array<{ image: Buffer; psm: PSM }>> {
  const variants: Array<{ image: Buffer; psm: PSM }> = [];

  try {
    // Normalize EXIF orientation first so phone portrait photos are upright
    const upright = sharp(buffer).rotate();
    const uprightBuf = await upright.toBuffer();
    const meta = await sharp(uprightBuf).metadata();
    const w = meta.width || 1200;
    const h = meta.height || 1600;

    // Target at least 1800px on the longest side (capped at 2400px) so thermal receipt digits stay crisp
    const longest = Math.max(w, h);
    const scaleFactor = longest < 1800 ? Math.min(3, 1800 / longest) : Math.min(1, 2400 / longest);
    const targetW = Math.max(1, Math.round(w * scaleFactor));

    // Pass 1: Upscaled grayscale + normalized contrast + light sharpen (best for crisp camera shots)
    const pass1 = await sharp(uprightBuf)
      .resize({ width: targetW, kernel: sharp.kernel.lanczos3 })
      .grayscale()
      .normalize()
      .sharpen({ sigma: 1.1 })
      .png()
      .toBuffer();
    variants.push({ image: pass1, psm: PSM.SINGLE_BLOCK });

    // Pass 2: High-contrast thermal boost with SPARSE_TEXT (helps when background has keyboard/notebook lines)
    const pass2 = await sharp(uprightBuf)
      .resize({ width: targetW, kernel: sharp.kernel.lanczos3 })
      .grayscale()
      .normalize()
      .linear(1.45, -35)
      .sharpen({ sigma: 1.4 })
      .png()
      .toBuffer();
    variants.push({ image: pass2, psm: PSM.SPARSE_TEXT });

    // Pass 3: Center vertical strip crop (eliminates surrounding desk/keyboard distraction)
    if (w >= 200 && h >= 200) {
      const cropW = Math.round(w * 0.68);
      const cropLeft = Math.max(0, Math.round((w - cropW) / 2));
      const pass3 = await sharp(uprightBuf)
        .extract({ left: cropLeft, top: 0, width: cropW, height: h })
        .resize({ width: Math.min(2200, Math.max(1600, cropW * 2)), kernel: sharp.kernel.lanczos3 })
        .grayscale()
        .normalize()
        .linear(1.35, -25)
        .sharpen({ sigma: 1.2 })
        .png()
        .toBuffer();
      variants.push({ image: pass3, psm: PSM.SINGLE_BLOCK });
    }

    // Pass 4: If photo looks landscape (stripped EXIF on rotated portrait receipt), try 90° and 270°
    if (w > h * 1.15) {
      for (const angle of [90, 270]) {
        const rotated = await sharp(uprightBuf)
          .rotate(angle)
          .resize({ width: 1800, withoutEnlargement: false, kernel: sharp.kernel.lanczos3 })
          .grayscale()
          .normalize()
          .sharpen({ sigma: 1.1 })
          .png()
          .toBuffer();
        variants.push({ image: rotated, psm: PSM.SINGLE_BLOCK });
      }
    }
  } catch {
    // Fallback to raw image buffer if sharp cannot decode an edge-case image
    variants.push({ image: buffer, psm: PSM.AUTO });
  }

  return variants;
}

export async function extractReceiptWithLocalOcr(
  buffer: Buffer,
  mimeType: string
): Promise<GeminiReceiptExtraction> {
  if (mimeType === 'application/pdf') {
    const text = await extractTextFromPdf(buffer);
    return parseReceiptText(text);
  }

  const variants = await buildPreprocessedVariants(buffer);
  let bestNonBlurryResult: GeminiReceiptExtraction | null = null;
  let lastResult: GeminiReceiptExtraction = {
    foundDonationLine: false,
    amountDt: 0,
    ticketNumber: '',
    matchedLine: '',
    isBlurry: true,
  };

  for (const variant of variants) {
    const text = await recognizeBufferWithPsm(variant.image, variant.psm);
    const parsed = parseReceiptText(text);
    lastResult = parsed;

    if (parsed.foundDonationLine && parsed.amountDt >= 1) {
      return parsed;
    }

    if (!parsed.isBlurry && (!bestNonBlurryResult || (parsed.ticketNumber && !bestNonBlurryResult.ticketNumber))) {
      bestNonBlurryResult = parsed;
    }
  }

  return bestNonBlurryResult ?? lastResult;
}
