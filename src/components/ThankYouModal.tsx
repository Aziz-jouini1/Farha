import React from 'react';
import { Heart, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { Language } from '../types';
import { TRANSLATIONS, getTierMessage } from '../i18n/translations';

interface ThankYouModalProps {
  open: boolean;
  amountDt: number;
  isSample: boolean;
  language: Language;
  onClose: () => void;
}

export const ThankYouModal: React.FC<ThankYouModalProps> = ({
  open,
  amountDt,
  isSample,
  language,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const tierLine = getTierMessage(amountDt, language);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E0868]/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="thank-you-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md rounded-3xl bg-white p-6 sm:p-8 text-center shadow-2xl border border-[#0E0868]/10 overflow-hidden"
          >
            {/* Subtle floating hearts */}
            <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-around opacity-40">
              <Heart className="w-5 h-5 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
              <Heart className="w-4 h-4 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
              <Heart className="w-5 h-5 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.thankYou.modalClose}
              className="absolute top-3 end-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-[#232323]/60 hover:text-[#0E0868] hover:bg-[#F8FAFC] transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div className="space-y-4 pt-2 relative z-10">
              <div className="mx-auto w-16 h-16 rounded-full bg-[#C82A45]/10 flex items-center justify-center">
                <Heart
                  className="w-9 h-9 text-[#C82A45] fill-[#C82A45] animate-gentle-heart"
                  aria-hidden="true"
                />
              </div>

              <p className="text-xs font-bold text-[#0077CC]">
                {isSample ? t.thankYou.sampleModeBadge : t.thankYou.receiptReadBadge}
                {' · '}
                <span className="tabular-nums">{amountDt} DT</span>
              </p>

              <h2
                id="thank-you-modal-title"
                className="font-title text-2xl font-extrabold text-[#0E0868]"
              >
                {t.thankYou.modalTitle}
              </h2>

              <p
                dir="rtl"
                lang="ar"
                className="font-title text-2xl sm:text-3xl font-extrabold text-[#C82A45] leading-snug py-1"
              >
                {t.thankYou.mandatoryArabicPhrase}
              </p>

              <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
                {tierLine}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full min-h-[50px] px-6 py-3 rounded-full bg-[#0077CC] text-white font-bold text-base hover:bg-[#0E0868] transition-colors shadow-sm"
                >
                  {t.thankYou.modalClose}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
