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
    // OCR often reads "1.000" as "l.000", "I.000", "i.000", "1/000", "1.(00", "1.L00", "1.OOO", or "1.00O"
    .replace(/(?:^|\s)[lIi|]([.,\/][0O(cCLl]{2,3})\b/g, ' 1$1')
    .replace(/\b(\d{1,3})\s*\/\s*([0O]{2,3})\b/gi, (_, whole: string, dec: string) => {
      return `${whole}.${dec.replace(/O/gi, '0')}`;
    })
    .replace(/(\d)[.,]([0O(cCLl][0O]{1,2})\b/g, (_, whole: string) => {
      return `${whole}.000`;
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

// Match full or partial/truncated Tunisian POS checkout donation labels
// (e.g. "DON VOLONTAIRE SOS", "DON VOLONTAI", "DON VOLONT", "DON VOL", "VOLONTAI", "DON SOS", "DON")
const NON_DONATION_LINE_RE =
  /\b(?:TOTAL|T0TAL|SOUS[- ]?TOTAL|ESPECES|CARTE|TICKET|RE[CÇ]U|FACTURE|MERCI|FIDELITE|RECLAMATION|SUGGESTION|CAISSE|CAISSIER|MAGASIN|AVENUE|RUE|TIMBRE|SAC\s+DE|RENDU|MONNAIE|TVA)\b/i;

const DONATION_LINE_PATTERNS: Array<{ pattern: RegExp; strong: boolean }> = [
  // "DON VOL..." with OCR tolerance (e.g. DON VOLONTAI, DON VOLCNTAL, OON VOLONTAI, DON VOLON, DON VOL, BON VOLONTAI)
  {
    pattern: /\b(?:DON|D0N|BON|DOM|0ON|OON|00N)\s+V[O0]?L[A-Z0-9]{0,10}(?:\s+S[O0]S)?\b/i,
    strong: true,
  },
  // Clipped prefix "[ON VOLONTAI" or standalone "VOLONT..." / "VOLCNT..."
  {
    pattern: /\bV[O0]L[O0C][NM]?[T1I][A-Z0-9]{0,8}\b/i,
    strong: true,
  },
  // "DON ... SOS" or "SOS DON" or "DONATION"
  {
    pattern: /\b(?:DON|D0N|D[O0]NAT[I1l][O0]N)\s+(?:POUR\s+|AUX\s+|DE\s+)?(?:VILLAGES?\s+D['’]?\s*ENFANTS\s+)?S[O0]S\b/i,
    strong: true,
  },
  {
    pattern: /\bS[O0]S\s+(?:DON|D0N|D[O0]NAT[I1l][O0]N)\b/i,
    strong: true,
  },
  {
    pattern: /\bD[O0]NAT[I1l][O0]N\b/i,
    strong: true,
  },
  // Standalone "DON" or "SOS" on an item line (weak match; checked against NON_DONATION_LINE_RE)
  {
    pattern: /\b(?:DON|D0N)\b/i,
    strong: false,
  },
  {
    pattern: /\bS[O0]S\b/i,
    strong: false,
  },
];

function findDonationLabelMatch(
  line: string
): { match: RegExpMatchArray; strong: boolean } | null {
  if (NON_DONATION_LINE_RE.test(line)) {
    return null;
  }
  for (const entry of DONATION_LINE_PATTERNS) {
    const m = line.match(entry.pattern);
    if (m) return { match: m, strong: entry.strong };
  }
  return null;
}

function extractLineDinarAmounts(segment: string): {
  values: number[];
  hasFormatted: boolean;
} {
  const formattedRegex = /(\d{1,4}[.,]\d{2,3})\b|\b(\d{1,4}(?:[.,]\d{1,3})?)\s*(?:DT|TND)\b/gi;
  const formattedValues: number[] = [];
  for (const m of segment.matchAll(formattedRegex)) {
    const raw = m[1] || m[2];
    if (!raw) continue;
    const val = parseDinarAmountToken(raw);
    if (val >= 1 && val <= 1000) {
      formattedValues.push(val);
    }
  }

  // Also catch lost-decimal 4-5 digit millime integers like "1000" or "2000"
  const millimeIntRegex = /\b([1-9]\d?000)\b/g;
  for (const m of segment.matchAll(millimeIntRegex)) {
    const val = parseDinarAmountToken(m[1]);
    if (val >= 1 && val <= 1000) {
      formattedValues.push(val);
    }
  }

  if (formattedValues.length > 0) {
    // Prefer whole-dinar values (e.g. 1.000, 2.000, 5.000) if a noisy non-integer number leaked in
    const wholeDinarValues = formattedValues.filter(
      (n) => Math.abs(n - Math.round(n)) <= 0.05
    );
    return {
      values: wholeDinarValues.length > 0 ? wholeDinarValues : formattedValues,
      hasFormatted: true,
    };
  }

  // Fallback only when no formatted price exists: bare integers (excluding e.g. "100 M")
  const bareRegex = /\b(\d{1,3})\b(?!\s*[Mm]\b)/g;
  const bareValues: number[] = [];
  for (const m of segment.matchAll(bareRegex)) {
    const val = parseDinarAmountToken(m[1]);
    if (val >= 1 && val <= 200) {
      bareValues.push(val);
    }
  }
  return { values: bareValues, hasFormatted: false };
}

interface ParsedReceiptInternal extends GeminiReceiptExtraction {
  strongMatchCount: number;
  weakMatchCount: number;
  formattedLineCount: number;
}

/**
 * Parse extracted receipt text for voluntary checkout donation lines
 * (does not require the full "DON VOLONTAIRE SOS" phrase; matches partial/truncated
 * labels such as "DON VOLONTAI", "DON VOLONT", "DON VOL", "DON SOS", or "DON").
 */
export function parseReceiptText(rawText: string): GeminiReceiptExtraction {
  const parsed = parseReceiptTextInternal(rawText);
  return {
    foundDonationLine: parsed.foundDonationLine,
    amountDt: parsed.amountDt,
    ticketNumber: parsed.ticketNumber,
    matchedLine: parsed.matchedLine,
    isBlurry: parsed.isBlurry,
  };
}

function parseReceiptTextInternal(rawText: string): ParsedReceiptInternal {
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
      strongMatchCount: 0,
      weakMatchCount: 0,
      formattedLineCount: 0,
    };
  }

  // Extract ticket / receipt number if visible (or date+time transaction fingerprint)
  let ticketNumber = '';
  const ticketPatterns = [
    /\b[T1Iij][I1l]CKET\s*(?:N[°oº0]?|NO|#)?\s*[:.\-]?\s*([0-9]{3,20})\b/i,
    /\b(?:RE[CÇ]U|FACTURE)\s*(?:N[°oº0]?|NO|#)?\s*[:.\-]?\s*([A-Z0-9\-/]{3,20})/i,
    /\bCA[I1l]SS[I1l]ER\s+[A-Z0-9]+\s+[T1Iij]?[I1l]?CKET\s*(?:N[°oº0]?|NO)?\s*[:.\-]?\s*([0-9]{3,20})\b/i,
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
  let strongMatchCount = 0;
  let weakMatchCount = 0;
  let formattedLineCount = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const found = findDonationLabelMatch(line);
    if (!found || found.match.index === undefined) continue;
    const matchIndex = found.match.index;
    const { match, strong } = found;

    // Leading quantity before label, e.g. "2 DON VOLONTAI 1.000 2.000" or "1 DON VOLONTAIRE SOS 1,000"
    const beforeLabel = line.slice(0, matchIndex).trim();
    const qtyMatch = beforeLabel.match(/(?:^|\s)([1-9]\d?)\s*[x×*]?\s*$/i);
    const leadingQty = qtyMatch ? Number.parseInt(qtyMatch[1], 10) : 1;

    // Normalize OCR noise in amounts after the donation label
    const rawAfterLabel = line.slice(matchIndex + match[0].length).trim();
    const afterLabel = normalizeOcrNumericNoise(rawAfterLabel);
    let snippet = line;

    let extracted = extractLineDinarAmounts(afterLabel);

    // If price wrapped onto the immediate next line
    if (extracted.values.length === 0 && idx + 1 < lines.length) {
      const nextLine = normalizeOcrNumericNoise(lines[idx + 1]);
      if (/^\s*\d{1,5}(?:[.,]\d{1,3})?\s*(?:DT|TND)?(?:\s+\d{1,5}(?:[.,]\d{1,3})?)?\s*$/i.test(nextLine)) {
        const nextExtracted = extractLineDinarAmounts(nextLine);
        if (nextExtracted.values.length > 0) {
          extracted = nextExtracted;
          snippet = `${line} ${lines[idx + 1]}`;
        }
      }
    }

    if (extracted.values.length === 0) {
      // Skip noise lines that have no readable dinar value
      continue;
    }

    const cleanSnippet = snippet
      .replace(/^[^A-Za-z0-9]+/, '')
      .replace(/[^A-Za-z0-9.,DTdt]+$/, '')
      .trim();
    matchedSnippets.push(cleanSnippet || snippet);
    if (strong) strongMatchCount += 1;
    else weakMatchCount += 1;
    if (extracted.hasFormatted) formattedLineCount += 1;

    if (extracted.values.length >= 2) {
      // Columns like [Unit Price] [Line Total] -> take rightmost line total
      totalDt += Math.round(extracted.values[extracted.values.length - 1]);
    } else {
      const singleAmount = extracted.values[0];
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
      strongMatchCount: 0,
      weakMatchCount: 0,
      formattedLineCount: 0,
    };
  }

  return {
    foundDonationLine: true,
    amountDt: totalDt,
    ticketNumber,
    matchedLine: matchedSnippets.join(' / ').slice(0, 180),
    isBlurry: false,
    strongMatchCount,
    weakMatchCount,
    formattedLineCount,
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

function scoreParsedResult(r: ParsedReceiptInternal): number {
  if (!r.foundDonationLine || r.amountDt < 1) return 0;
  return (
    r.strongMatchCount * 100 +
    r.formattedLineCount * 25 +
    r.weakMatchCount * 5 +
    (r.ticketNumber ? 10 : 0)
  );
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
  let bestFoundResult: ParsedReceiptInternal | null = null;
  let bestNonBlurryResult: ParsedReceiptInternal | null = null;
  let bestTicketNumber = '';
  let lastResult: ParsedReceiptInternal = {
    foundDonationLine: false,
    amountDt: 0,
    ticketNumber: '',
    matchedLine: '',
    isBlurry: true,
    strongMatchCount: 0,
    weakMatchCount: 0,
    formattedLineCount: 0,
  };

  for (const variant of variants) {
    const text = await recognizeBufferWithPsm(variant.image, variant.psm);
    const parsed = parseReceiptTextInternal(text);
    lastResult = parsed;

    if (parsed.ticketNumber && !bestTicketNumber) {
      bestTicketNumber = parsed.ticketNumber;
    }

    if (parsed.foundDonationLine && parsed.amountDt >= 1) {
      if (!bestFoundResult || scoreParsedResult(parsed) > scoreParsedResult(bestFoundResult)) {
        bestFoundResult = parsed;
      }
      // Return immediately only when this pass is at least as good as any prior pass AND has a ticket number
      if (
        parsed.strongMatchCount > 0 &&
        parsed.formattedLineCount > 0 &&
        parsed.ticketNumber &&
        bestFoundResult === parsed
      ) {
        return {
          foundDonationLine: parsed.foundDonationLine,
          amountDt: parsed.amountDt,
          ticketNumber: parsed.ticketNumber,
          matchedLine: parsed.matchedLine,
          isBlurry: parsed.isBlurry,
        };
      }
    }

    if (
      !parsed.isBlurry &&
      (!bestNonBlurryResult || (parsed.ticketNumber && !bestNonBlurryResult.ticketNumber))
    ) {
      bestNonBlurryResult = parsed;
    }
  }

  const chosen = bestFoundResult ?? bestNonBlurryResult ?? lastResult;
  return {
    foundDonationLine: chosen.foundDonationLine,
    amountDt: chosen.amountDt,
    ticketNumber: chosen.ticketNumber || bestTicketNumber,
    matchedLine: chosen.matchedLine,
    isBlurry: chosen.isBlurry,
  };
}
