import React, { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  UploadCloud,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { ActiveReceipt, ImpactState, Language, ReceiptAnalyzeResponse } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { ContributorsSection } from './ContributorsSection';

interface UploadScreenProps {
  language: Language;
  authToken: string;
  impactState: ImpactState;
  onUnauthorized: () => void;
  onReceiptReady: (receipt: ActiveReceipt) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const MAX_BYTES = 10 * 1024 * 1024;

export const UploadScreen: React.FC<UploadScreenProps> = ({
  language,
  authToken,
  impactState,
  onUnauthorized,
  onReceiptReady,
}) => {
  const t = TRANSLATIONS[language];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState<string | null>(null);
  const [isPdfPreview, setIsPdfPreview] = useState(false);

  const [errorBanner, setErrorBanner] = useState<{
    type: 'duplicate' | 'validation' | 'retryable';
    message: string;
  } | null>(null);

  const [lastFile, setLastFile] = useState<File | null>(null);
  const [canRetryAutoRead, setCanRetryAutoRead] = useState(false);
  const [detectedReceipt, setDetectedReceipt] = useState<ActiveReceipt | null>(null);

  const resetState = () => {
    setErrorBanner(null);
    setPreviewUrl(null);
    setPreviewFileName(null);
    setIsPdfPreview(false);
    setLastFile(null);
    setCanRetryAutoRead(false);
    setDetectedReceipt(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('READ_FAILED'));
        }
      };
      reader.onerror = () => reject(new Error('READ_FAILED'));
      reader.readAsDataURL(file);
    });

  const optimizeImageForOcr = async (
    rawDataUrl: string,
    mimeType: string
  ): Promise<{ dataUrl: string; mimeType: string }> => {
    if (mimeType === 'application/pdf') {
      return { dataUrl: rawDataUrl, mimeType };
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 2200;
        const { width, height } = img;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawDataUrl, mimeType });
          return;
        }
        // Drawing via canvas bakes mobile EXIF rotation into upright pixels for OCR
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.92);
        resolve({ dataUrl: compressed, mimeType: 'image/jpeg' });
      };
      img.onerror = () => resolve({ dataUrl: rawDataUrl, mimeType });
      img.src = rawDataUrl;
    });
  };

  const handleFile = async (file: File) => {
    setErrorBanner(null);
    setDetectedReceipt(null);

    const mime = file.type.toLowerCase();
    if (!ACCEPTED_MIME_TYPES.has(mime)) {
      setErrorBanner({ type: 'validation', message: t.upload.wrongType });
      return;
    }
    if (file.size > MAX_BYTES) {
      setErrorBanner({ type: 'validation', message: t.upload.fileTooLarge });
      return;
    }

    setLastFile(file);
    setCanRetryAutoRead(false);
    setPreviewFileName(file.name);
    setIsPdfPreview(mime === 'application/pdf');
    setIsLoading(true);

    try {
      const rawDataUrl = await readFileAsDataUrl(file);
      if (mime !== 'application/pdf') {
        setPreviewUrl(rawDataUrl);
      } else {
        setPreviewUrl(null);
      }

      const payload = await optimizeImageForOcr(rawDataUrl, mime);

      const res = await fetch('/api/receipt/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          fileBase64: payload.dataUrl,
          mimeType: payload.mimeType,
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      if (res.status === 409) {
        setErrorBanner({
          type: 'duplicate',
          message: t.upload.duplicateMessage,
        });
        setIsLoading(false);
        return;
      }

      if (!res.ok) {
        setCanRetryAutoRead(true);
        setErrorBanner({
          type: 'retryable',
          message: t.upload.apiError,
        });
        setIsLoading(false);
        return;
      }

      const data = (await res.json()) as ReceiptAnalyzeResponse;

      if (data.status === 'ok' && data.amountDt >= 1) {
        setDetectedReceipt({
          amountDt: data.amountDt,
          matchedLine: data.matchedLine || 'DON VOLONTAIRE',
          ticketHash: data.ticketHash,
          fileHash: data.fileHash,
          allocationToken: data.allocationToken,
          isSample: false,
        });
        return;
      }

      setErrorBanner({
        type: 'retryable',
        message:
          data.status === 'unreadable'
            ? t.upload.fallbackMessageUnreadable
            : t.upload.fallbackMessageNoLine,
      });
    } catch {
      setCanRetryAutoRead(true);
      setErrorBanner({
        type: 'retryable',
        message: t.upload.apiError,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden">
      {/* Full-bleed campaign background image with soft veil */}
      <img
        src="/assets/aistudio/image_d55eb28a.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center"
        referrerPolicy="no-referrer"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0E0868]/75 via-[#0E0868]/55 to-[#F8FAFC]/90"
      />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
        <div className="text-center space-y-3 text-white">
          <p className="text-xs sm:text-sm font-bold text-[#00AEEF]">
            {t.stepsProgress.step2}
          </p>
          <h1 className="font-title text-2xl sm:text-4xl font-extrabold text-balance drop-shadow-sm">
            {t.upload.title}
          </h1>
          <p className="text-sm sm:text-base text-white/90 max-w-xl mx-auto leading-relaxed">
            {t.upload.subtitle}
          </p>
        </div>

        {/* Hidden inputs: standard picker + phone camera capture */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,application/pdf"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />

        {/* Upload Dropzone with frosted white blur */}
        {!isLoading && !detectedReceipt && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className={`rounded-3xl bg-white/88 backdrop-blur-xl border-2 border-dashed p-6 sm:p-10 text-center shadow-2xl transition-colors ${
              isDragging
                ? 'border-[#00AEEF] bg-white/95'
                : 'border-[#0077CC]/45 hover:border-[#00AEEF]'
            }`}
          >
            <div className="flex flex-col items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-[#00AEEF]/15 flex items-center justify-center text-[#0077CC]">
                <UploadCloud className="w-9 h-9" aria-hidden="true" />
              </div>

              <div className="space-y-1.5">
                <p className="font-title text-lg sm:text-xl font-bold text-[#0E0868]">
                  {t.upload.dropTitle}
                </p>
                <p className="text-xs sm:text-sm text-[#232323]/75">
                  {t.upload.dropHint}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-7 py-3 rounded-full bg-[#0077CC] text-white font-bold text-base hover:bg-[#0E0868] transition-colors shadow-sm"
                >
                  <UploadCloud className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.upload.chooseFile}</span>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 py-3 rounded-full bg-[#0077CC]/10 text-[#0077CC] border border-[#0077CC]/30 font-bold text-base hover:bg-[#0077CC] hover:text-white transition-colors"
                >
                  <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.upload.takePhoto}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Preview & Loading State */}
        {isLoading && (
          <div className="rounded-3xl bg-white/90 backdrop-blur-xl border border-white/80 p-8 sm:p-10 text-center space-y-6 shadow-2xl">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={previewFileName ?? 'Ticket'}
                className="max-h-56 mx-auto rounded-xl border border-[#0E0868]/10 object-contain"
              />
            )}
            {isPdfPreview && previewFileName && (
              <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#0E0868]/15 text-sm font-bold text-[#0E0868]">
                <FileText className="w-5 h-5 text-[#0077CC]" aria-hidden="true" />
                <span>{previewFileName}</span>
              </div>
            )}

            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full border-4 border-[#00AEEF]/30 border-t-[#00AEEF] animate-spin" />
              <h2 className="font-title text-xl font-bold text-[#0E0868]">
                {t.upload.loadingTitle}
              </h2>
              <p className="text-sm text-[#232323]/75">{t.upload.loadingSubtitle}</p>
            </div>
          </div>
        )}

        {/* Detected Receipt Confirmation Card (matched line + locked DT amount) */}
        {detectedReceipt && !isLoading && (
          <div className="rounded-3xl bg-white/92 backdrop-blur-xl border border-white/80 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt={previewFileName ?? 'Ticket'}
                  className="max-h-44 sm:w-36 rounded-xl border border-[#0E0868]/10 object-contain shrink-0"
                />
              )}
              {isPdfPreview && previewFileName && (
                <div className="inline-flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#0E0868]/15 text-sm font-bold text-[#0E0868] shrink-0">
                  <FileText className="w-5 h-5 text-[#0077CC]" aria-hidden="true" />
                  <span>{previewFileName}</span>
                </div>
              )}

              <div className="flex-1 space-y-3 text-center sm:text-start w-full">
                <div className="inline-flex items-center gap-2 text-[#0077CC] font-title text-lg sm:text-xl font-extrabold">
                  <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span>{t.upload.detectedTitle}</span>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#232323]/70">
                    {t.upload.detectedLineLabel}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-bold text-[#0E0868] bg-[#F8FAFC] border border-[#0E0868]/12 rounded-xl px-4 py-2.5 break-words tabular-nums">
                    {detectedReceipt.matchedLine}
                  </p>
                </div>

                <div className="flex items-baseline justify-center sm:justify-start gap-2.5 pt-1">
                  <span className="text-sm font-bold text-[#232323]/75">
                    {t.upload.detectedAmountLabel} :
                  </span>
                  <span className="font-title text-3xl sm:text-4xl font-extrabold text-[#0E0868] tabular-nums">
                    {detectedReceipt.amountDt} DT
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-[#0E0868]/10">
              <button
                type="button"
                onClick={() => onReceiptReady(detectedReceipt)}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[52px] px-7 py-3 rounded-full bg-[#0077CC] text-white font-bold text-base hover:bg-[#0E0868] transition-colors shadow-sm"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.upload.confirmDetectedBtn}</span>
              </button>

              <button
                type="button"
                onClick={resetState}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-full bg-[#0077CC]/10 text-[#0077CC] font-bold text-sm hover:bg-[#0077CC] hover:text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>{t.upload.retryUpload}</span>
              </button>
            </div>
          </div>
        )}

        {/* Duplicate Ticket / Validation / Fallback States */}
        {errorBanner && !isLoading && !detectedReceipt && (
          <div className="rounded-3xl bg-white/92 backdrop-blur-xl border border-white/80 p-6 sm:p-8 space-y-5 shadow-2xl">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={previewFileName ?? 'Ticket'}
                className="max-h-44 mx-auto rounded-xl border border-[#0E0868]/10 object-contain"
              />
            )}

            <div className="flex items-start gap-3">
              <AlertCircle
                className={`w-6 h-6 shrink-0 mt-0.5 ${
                  errorBanner.type === 'duplicate' ? 'text-[#C82A45]' : 'text-[#0077CC]'
                }`}
                aria-hidden="true"
              />
              <div className="space-y-1.5">
                <h2 className="font-title text-lg font-bold text-[#0E0868]">
                  {errorBanner.type === 'duplicate'
                    ? t.upload.duplicateTitle
                    : t.upload.fallbackTitle}
                </h2>
                <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
                  {errorBanner.message}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {errorBanner.type === 'retryable' && canRetryAutoRead && lastFile && (
                <button
                  type="button"
                  onClick={() => void handleFile(lastFile)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#0077CC] text-white font-bold text-sm hover:bg-[#0E0868] transition-colors"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.upload.retryAutoRead}</span>
                </button>
              )}

              <button
                type="button"
                onClick={resetState}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-[#0077CC]/10 text-[#0077CC] font-bold text-sm hover:bg-[#0077CC] hover:text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>
                  {errorBanner.type === 'duplicate'
                    ? t.upload.duplicateRetry
                    : t.upload.retryUpload}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Privacy Reassurance */}
        <div className="rounded-2xl bg-white/85 backdrop-blur-md border border-white/80 flex items-start gap-2.5 text-xs sm:text-sm text-[#0E0868] p-4 shadow-sm">
          <ShieldCheck className="w-5 h-5 text-[#0077CC] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed font-medium">{t.upload.privacyHint}</p>
        </div>

        {/* Personal Donation Total & Contributors List */}
        <ContributorsSection language={language} impactState={impactState} />
      </div>
    </div>
  );
};
