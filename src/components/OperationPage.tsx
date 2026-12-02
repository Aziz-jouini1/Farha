import React from 'react';
import { Upload, ArrowLeft, ArrowRight, CheckCircle2, Cpu } from 'lucide-react';
import type { Language, Screen } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  StepCheckoutIcon,
  StepUploadIcon,
  StepHeartImpactIcon,
  CauseIllustration,
} from './CauseIllustrations';

interface OperationPageProps {
  language: Language;
  isAuthenticated: boolean;
  onNavigate: (screen: Screen) => void;
}

export const OperationPage: React.FC<OperationPageProps> = ({
  language,
  isAuthenticated,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background campaign image */}
      <img
        src="/assets/aistudio/image_d55eb28a.png"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none opacity-25"
        referrerPolicy="no-referrer"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[#F8FAFC]/75 backdrop-blur-sm pointer-events-none"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {/* Header Banner with campaign photo background */}
        <section className="relative rounded-3xl overflow-hidden bg-[#0E0868] text-white p-6 sm:p-10 shadow-lg">
          <img
            src="/assets/aistudio/e27b0f6c-a009-408f-9eed-d05f09492d66_b6489794.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
            referrerPolicy="no-referrer"
          />
          <div className="relative z-10 space-y-4">
            <h1 className="font-title text-2xl sm:text-4xl font-extrabold text-balance">
              {t.operation.title}
            </h1>
            <p className="text-base sm:text-lg text-white/95 max-w-2xl leading-relaxed">
              {t.operation.subtitle}
            </p>
          </div>
        </section>

        {/* 4-Step Illustrated Flow */}
        <section className="space-y-5" aria-labelledby="op-flow-heading">
          <h2
            id="op-flow-heading"
            className="font-title text-2xl font-extrabold text-[#0E0868]"
          >
            {t.operation.flowTitle}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {t.operation.flowSteps.map((step, idx) => (
              <div
                key={step.title}
                className="rounded-2xl bg-white/92 backdrop-blur-md border border-white/80 p-5 space-y-3 shadow-sm"
              >
                <div>
                  {idx === 0 && <StepCheckoutIcon className="w-12 h-12" />}
                  {idx === 1 && <StepUploadIcon className="w-12 h-12" />}
                  {idx === 2 && <StepHeartImpactIcon className="w-12 h-12" />}
                  {idx === 3 && (
                    <CauseIllustration cause="school_bus" className="w-12 h-12" />
                  )}
                </div>
                <h3 className="font-title text-base font-bold text-[#0E0868]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#232323]/80 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Visual Story Diptych: Joy & Education */}
        <section className="rounded-3xl overflow-hidden bg-white/90 backdrop-blur-md border border-white/80 p-3 shadow-md">
          <img
            src="/assets/aistudio/image_75f32762.png"
            alt={
              language === 'fr'
                ? 'Moments de joie et d’apprentissage soutenus par l’opération 1 dinar'
                : 'لحظات فرح وتعلم تدعمها حملة 1 دينار'
            }
            className="w-full h-auto rounded-2xl object-cover"
            referrerPolicy="no-referrer"
          />
        </section>

        {/* Verified sosve.tn Facts + Clearly Marked Placeholder */}
        <section className="rounded-3xl bg-white/92 backdrop-blur-md border border-white/80 p-6 sm:p-8 space-y-5 shadow-md">
          <h2 className="font-title text-2xl font-extrabold text-[#0E0868]">
            {t.operation.sosveTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
            {t.operation.sosveVerifiedIntro}
          </p>

          <ul className="space-y-2.5">
            {t.operation.sosvePoints.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm sm:text-base text-[#232323]">
                <CheckCircle2
                  className="w-5 h-5 text-[#00AEEF] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-2xl bg-[#F8FAFC] border border-dashed border-[#0077CC]/45 p-5 space-y-1.5">
            <p className="text-xs font-bold text-[#0077CC]">
              {t.operation.placeholderLabel}
            </p>
            <p className="text-sm text-[#232323]/80 italic leading-relaxed">
              {t.operation.placeholderText}
            </p>
          </div>
        </section>

        {/* How Receipt Reading Works & Its Limits */}
        <section className="rounded-3xl bg-white/92 backdrop-blur-md border border-white/80 p-6 sm:p-8 space-y-4 shadow-md">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-6 h-6 text-[#0077CC] shrink-0" aria-hidden="true" />
            <h2 className="font-title text-xl sm:text-2xl font-extrabold text-[#0E0868]">
              {t.operation.ocrTitle}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
            {t.operation.ocrDescription}
          </p>
          <ul className="space-y-2 list-disc list-inside text-sm text-[#232323]/80">
            {t.operation.ocrLimits.map((limit) => (
              <li key={limit} className="leading-relaxed">
                {limit}
              </li>
            ))}
          </ul>
        </section>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-7 py-3 rounded-full bg-[#0077CC] text-white font-bold text-base hover:bg-[#0E0868] transition-colors shadow-sm"
            >
              <Upload className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.operation.backToUpload}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center justify-center gap-2 min-h-[50px] px-7 py-3 rounded-full bg-[#0077CC] text-white font-bold text-base hover:bg-[#0E0868] transition-colors shadow-sm"
            >
              <BackArrow className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.operation.backToLogin}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
