import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Heart,
  Info,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Unlock,
} from 'lucide-react';
import type {
  ActiveReceipt,
  AllocationMap,
  CauseId,
  ImpactState,
  Language,
  Screen,
} from '../types';
import { TRANSLATIONS, getTierMessage } from '../i18n/translations';
import { CauseIllustration } from './CauseIllustrations';
import { ContributorsSection } from './ContributorsSection';

interface ImpactScreenProps {
  language: Language;
  authToken: string;
  receipt: ActiveReceipt;
  impactState: ImpactState;
  onUnauthorized: () => void;
  onImpactUpdated: (updated: ImpactState) => void;
  onNavigate: (screen: Screen) => void;
}

const CAUSE_ORDER: CauseId[] = [
  'pens',
  'books',
  'backpacks',
  'clothes_tablets',
  'school_bus',
];

function createEmptyAllocations(): AllocationMap {
  return {
    pens: 0,
    books: 0,
    backpacks: 0,
    clothes_tablets: 0,
    school_bus: 0,
  };
}

export const ImpactScreen: React.FC<ImpactScreenProps> = ({
  language,
  authToken,
  receipt,
  impactState,
  onUnauthorized,
  onImpactUpdated,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const amount = receipt.amountDt;

  // Animated count-up for the donated amount
  const [displayAmount, setDisplayAmount] = useState(0);
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayAmount(amount);
      return;
    }

    let rafId = 0;
    const duration = 700;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayAmount(Math.round(eased * amount));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [amount]);

  const [allocations, setAllocations] = useState<AllocationMap>(createEmptyAllocations);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showFloatingHearts, setShowFloatingHearts] = useState(false);

  const totalAllocated = CAUSE_ORDER.reduce((sum, id) => sum + allocations[id], 0);
  const remaining = Math.max(0, amount - totalAllocated);

  const handleStep = (cause: CauseId, delta: number) => {
    if (isConfirmed) return;
    setAllocations((prev) => {
      const current = prev[cause];
      if (delta > 0) {
        if (remaining <= 0) return prev;
        const add = Math.min(delta, remaining);
        return { ...prev, [cause]: current + add };
      }
      if (delta < 0) {
        if (current <= 0) return prev;
        return { ...prev, [cause]: Math.max(0, current + delta) };
      }
      return prev;
    });
  };

  const handleAllHere = (cause: CauseId) => {
    if (isConfirmed) return;
    const next = createEmptyAllocations();
    next[cause] = amount;
    setAllocations(next);
  };

  const handleAutoSplit = () => {
    if (isConfirmed) return;
    const next = createEmptyAllocations();
    const base = Math.floor(amount / CAUSE_ORDER.length);
    let extra = amount - base * CAUSE_ORDER.length;
    for (const id of CAUSE_ORDER) {
      next[id] = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra -= 1;
    }
    setAllocations(next);
  };

  const handleConfirm = async () => {
    if (remaining !== 0 || isConfirmed || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/allocations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          amountDt: amount,
          allocations,
          fileHash: receipt.fileHash,
          ticketHash: receipt.ticketHash,
          allocationToken: receipt.allocationToken,
          isSample: receipt.isSample,
        }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      if (!res.ok) {
        throw new Error('ALLOCATION_ERROR');
      }

      const updated = (await res.json()) as ImpactState;
      onImpactUpdated(updated);
      setIsConfirmed(true);
      setShowFloatingHearts(true);
      setTimeout(() => setShowFloatingHearts(false), 3000);
    } catch {
      setSubmitError(
        language === 'fr'
          ? 'Impossible d’enregistrer votre choix pour le moment. Veuillez réessayer.'
          : 'تعذر حفظ اختيارك حالياً. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const tierFr = getTierMessage(amount, 'fr');
  const tierAr = getTierMessage(amount, 'ar');

  const collectivePct = Math.min(
    100,
    Math.round((impactState.demoTotalCollectiveDt / impactState.demoCollectiveGoalDt) * 100)
  );
  const busPct = Math.min(
    100,
    Math.round((impactState.demoTotalsByCause.school_bus / impactState.demoBusGoalDt) * 100)
  );

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Subtle full-page campaign background with frosted white atmosphere */}
      <img
        src="/assets/aistudio/e27b0f6c-a009-408f-9eed-d05f09492d66_b6489794.jpg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none opacity-25"
        referrerPolicy="no-referrer"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[#F8FAFC]/75 backdrop-blur-sm pointer-events-none"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-9 space-y-8">
        {/* 1, 2, 3. Emotional Thank-You Hero Block paired with the joyful Farha scene */}
        <section className="relative rounded-3xl bg-white/90 backdrop-blur-xl border border-white/80 p-5 sm:p-8 shadow-lg overflow-hidden">
          {showFloatingHearts && (
            <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-around">
              <Heart className="w-6 h-6 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
              <Heart className="w-5 h-5 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
              <Heart className="w-6 h-6 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
              <Heart className="w-5 h-5 text-[#C82A45] fill-[#C82A45] animate-float-heart" />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 relative z-10">
            <div className="lg:col-span-7 text-center lg:text-start space-y-4">
              <p className="text-xs sm:text-sm font-bold text-[#0077CC]">
                {t.stepsProgress.step3}
                {' · '}
                {t.impact.amountLabel}
              </p>

              {/* 1. Huge count-up amount */}
              <div className="flex items-center justify-center lg:justify-start gap-3 flex-wrap">
                <Heart
                  className="w-8 h-8 sm:w-10 sm:h-10 text-[#C82A45] fill-[#C82A45] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-title text-5xl sm:text-7xl font-extrabold text-[#0E0868] tabular-nums tracking-tight">
                  {displayAmount} DT
                </span>
              </div>

              {impactState.myDonations && (
                <p className="text-xs sm:text-sm font-bold text-[#0077CC] tabular-nums">
                  {t.impact.myTotalLabel} : {impactState.myDonations.totalDt} DT ({impactState.myDonations.donationsCount}{' '}
                  {t.impact.myDonationsCount})
                </p>
              )}

              {/* 2. Mandatory Arabic phrase for EVERY donor */}
              <p
                dir="rtl"
                lang="ar"
                className="font-title text-2xl sm:text-4xl font-extrabold text-[#C82A45] leading-snug pt-1"
              >
                {t.thankYou.mandatoryArabicPhrase}
              </p>

              {/* 3. Adapted second line of appreciation (FR & AR) */}
              <div className="max-w-xl mx-auto lg:mx-0 space-y-1.5 pt-1">
                <p className="text-base sm:text-lg font-semibold text-[#232323]">
                  {language === 'fr' ? tierFr : tierAr}
                </p>
                <p
                  dir={language === 'fr' ? 'rtl' : 'ltr'}
                  lang={language === 'fr' ? 'ar' : 'fr'}
                  className="text-sm text-[#232323]/75"
                >
                  {language === 'fr' ? tierAr : tierFr}
                </p>
              </div>
            </div>

            {/* Left half of diptych: Joy & Warmth ("Farha") */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[300px] aspect-[19/20] rounded-2xl overflow-hidden shadow-md border border-[#0E0868]/10">
                <img
                  src="/assets/aistudio/image_75f32762.png"
                  alt={
                    language === 'fr'
                      ? 'Sourires et joie partagée grâce à votre geste solidaire'
                      : 'ابتسامات وفرحة مشتركة بفضل لفتتك التضامنية'
                  }
                  className="w-full h-full object-cover object-left scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 4. Donor's Allocation Choice (5 Cards) */}
        <section id="choice-section" className="space-y-5 scroll-mt-20" aria-labelledby="choice-heading">
          <div className="rounded-2xl bg-white/90 backdrop-blur-md border border-white/80 p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center gap-5">
            <img
              src="/assets/aistudio/image_d55eb28a.png"
              alt={
                language === 'fr'
                  ? 'Des enfants prêts pour l’école avec leurs sacs à dos'
                  : 'أطفال مستعدون للمدرسة بمحافظهم'
              }
              className="w-full sm:w-44 h-32 sm:h-28 rounded-xl object-cover shrink-0 border border-[#0E0868]/10"
              referrerPolicy="no-referrer"
            />
            <div className="text-center sm:text-start space-y-1.5 flex-1">
              <h2
                id="choice-heading"
                className="font-title text-2xl sm:text-3xl font-extrabold text-[#0E0868] scroll-mt-24"
              >
                {t.impact.choiceTitle}
              </h2>
              <p className="text-sm sm:text-base font-semibold text-[#0077CC]">
                {t.impact.choiceHelper}
              </p>
            </div>
          </div>

          {/* Allocation Status Strip + Quick Split */}
          <div className="rounded-2xl bg-[#0E0868] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base font-bold tabular-nums">
              <span>
                {t.impact.allocatedLabel}: {totalAllocated} / {amount} DT
              </span>
              <span aria-hidden="true" className="text-[#00AEEF]">
                ·
              </span>
              <span className={remaining === 0 ? 'text-[#00AEEF]' : 'text-white'}>
                {t.impact.remainingLabel}: {remaining} DT
              </span>
            </div>

            {!isConfirmed && (
              <button
                type="button"
                onClick={handleAutoSplit}
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-[#0077CC] text-white text-sm font-bold hover:bg-[#00AEEF] hover:text-[#0E0868] transition-colors whitespace-nowrap"
              >
                {t.impact.autoSplitBtn}
              </button>
            )}
          </div>

          {/* 5 Cause Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CAUSE_ORDER.map((causeId) => {
              const copy = t.impact.causes[causeId];
              const selected = allocations[causeId];
              const isBus = causeId === 'school_bus';
              const currentCauseTotal = impactState.demoTotalsByCause[causeId];

              return (
                <div
                  key={causeId}
                  onClick={() => {
                    if (!isConfirmed && remaining > 0) {
                      handleStep(causeId, 1);
                    }
                  }}
                  className={`rounded-2xl bg-white/92 backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all shadow-sm ${
                    selected > 0
                      ? 'border-2 border-[#00AEEF] ring-2 ring-[#00AEEF]/20'
                      : 'border border-[#0E0868]/15'
                  } ${
                    !isConfirmed && remaining > 0
                      ? 'cursor-pointer hover:border-[#0077CC] hover:shadow-md'
                      : ''
                  } ${isBus ? 'md:col-span-2' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    <CauseIllustration cause={causeId} className="w-14 h-14 shrink-0" />
                    <div className="space-y-1 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-title text-lg font-bold text-[#0E0868]">
                          {copy.title}
                        </h3>
                        <span className="text-xs text-[#232323]/70 font-semibold tabular-nums whitespace-nowrap">
                          {currentCauseTotal} DT ({t.impact.demoBadge.split('/')[0].trim()})
                        </span>
                      </div>
                      <p className="text-sm text-[#232323]/80 leading-relaxed">
                        {copy.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* School Bus Dedicated Progress Bar */}
                  {isBus && (
                    <div className="rounded-xl bg-[#F8FAFC] border border-[#0E0868]/10 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#0E0868] tabular-nums">
                        <span>
                          {t.impact.busGoalTitle} · {t.impact.busGoalSubtitle}
                        </span>
                        <span>
                          {busPct}% ({impactState.demoTotalsByCause.school_bus} / {impactState.demoBusGoalDt} DT)
                        </span>
                      </div>
                      <div className="h-3.5 w-full rounded-full bg-[#0E0868]/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#00AEEF] transition-all duration-700"
                          style={{ width: `${busPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Stepper Controls (locked strictly to donated amount) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#0E0868]/10">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStep(causeId, -1);
                        }}
                        disabled={isConfirmed || selected <= 0}
                        aria-label={`-1 DT ${copy.title}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#0077CC] text-white disabled:opacity-35 hover:bg-[#0E0868] transition-colors"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <span className="min-w-[68px] text-center font-title text-lg font-extrabold text-[#0E0868] tabular-nums">
                        {selected} DT
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStep(causeId, 1);
                        }}
                        disabled={isConfirmed || remaining <= 0}
                        aria-label={`+1 DT ${copy.title}`}
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full bg-[#0077CC] text-white disabled:opacity-35 hover:bg-[#0E0868] transition-colors"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {!isConfirmed && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAllHere(causeId);
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-full bg-[#0077CC]/10 text-[#0077CC] text-xs sm:text-sm font-bold hover:bg-[#0077CC] hover:text-white transition-colors whitespace-nowrap"
                      >
                        {t.impact.allHereBtn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Confirm Choice CTA or Confirmed Banner */}
          <div className="text-center space-y-3 pt-2">
            {submitError && (
              <p className="text-sm font-bold text-[#C82A45]">{submitError}</p>
            )}

            {!isConfirmed ? (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={remaining !== 0 || isSubmitting}
                className="inline-flex items-center justify-center gap-2 min-h-[54px] px-9 py-3.5 rounded-full bg-[#0077CC] text-white text-base sm:text-lg font-bold hover:bg-[#0E0868] transition-colors shadow-md disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting ? t.impact.confirmingBtn : t.impact.confirmChoiceBtn}
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-white/95 border border-[#00AEEF] p-5 text-[#0E0868] max-w-xl mx-auto space-y-1 shadow-md">
                <div className="flex items-center justify-center gap-2 font-title text-lg font-extrabold">
                  <CheckCircle2 className="w-5 h-5 text-[#0077CC]" aria-hidden="true" />
                  <span>{t.impact.confirmedBannerTitle}</span>
                </div>
                <p className="text-sm font-medium">{t.impact.confirmedBannerText}</p>
              </div>
            )}

            <p className="text-xs text-[#232323]/80 max-w-xl mx-auto">
              {t.impact.demoChoiceNote}
            </p>
          </div>
        </section>

        {/* 5. Collective Progress & Milestones (Demo Data) paired with the classroom learning scene */}
        <section
          className="rounded-3xl bg-white/92 backdrop-blur-xl border border-white/80 p-6 sm:p-8 space-y-6 shadow-lg"
          aria-labelledby="collective-heading"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6">
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2
                    id="collective-heading"
                    className="font-title text-2xl font-extrabold text-[#0E0868]"
                  >
                    {t.impact.collectiveTitle}
                  </h2>
                  <p className="text-sm text-[#232323]/80">{t.impact.collectiveSubtitle}</p>
                </div>
                <span className="text-xs font-bold text-[#0077CC] whitespace-nowrap">
                  {t.impact.demoBadge}
                </span>
              </div>

              {/* Big Overall Progress Bar */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-4 text-sm sm:text-base font-bold text-[#0E0868] tabular-nums">
                  <span>
                    {impactState.demoTotalCollectiveDt} DT / {impactState.demoCollectiveGoalDt} DT
                  </span>
                  <span className="text-xl font-extrabold text-[#0077CC]">
                    {collectivePct}%
                  </span>
                </div>
                <div className="h-5 w-full rounded-full bg-[#0E0868]/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#00AEEF] transition-all duration-700"
                    style={{ width: `${collectivePct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Right half of diptych: Education & Learning Impact */}
            <div className="lg:col-span-4 flex justify-center">
              <div className="w-full max-w-[260px] aspect-[19/20] rounded-2xl overflow-hidden border border-[#0E0868]/10 shadow-sm">
                <img
                  src="/assets/aistudio/image_75f32762.png"
                  alt={
                    language === 'fr'
                      ? 'Soutien scolaire, livres et fournitures pour réussir à l’école'
                      : 'دعم مدرسي وكتب وأدوات تساعد الأطفال على النجاح'
                  }
                  className="w-full h-full object-cover object-right scale-[1.03]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>

          {/* Milestones Track */}
          <div className="space-y-3 pt-2">
            <h3 className="font-title text-base font-bold text-[#0E0868]">
              {t.impact.milestonesTitle}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {impactState.milestones.map((milestone) => {
                const copy = t.impact.causes[milestone.id];
                return (
                  <div
                    key={milestone.id}
                    className={`rounded-2xl p-4 border text-center flex flex-col items-center gap-2 transition-colors ${
                      milestone.unlocked
                        ? 'bg-[#00AEEF]/12 border-[#00AEEF] text-[#0E0868]'
                        : 'bg-[#F8FAFC] border-[#0E0868]/10 text-[#232323]/65'
                    }`}
                  >
                    <CauseIllustration cause={milestone.id} className="w-11 h-11" />
                    <span className="font-title text-xs sm:text-sm font-bold leading-tight">
                      {copy.milestoneLabel}
                    </span>
                    <span className="text-[11px] font-bold tabular-nums">
                      {milestone.thresholdDt} DT
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                      {milestone.unlocked ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-[#0077CC]" aria-hidden="true" />
                          <span className="text-[#0077CC]">{t.impact.unlockedLabel}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.impact.lockedLabel}</span>
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Secondary Navigation Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-4 border-t border-[#0E0868]/10">
            <button
              type="button"
              onClick={() => onNavigate('operation')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#0077CC] text-white font-bold text-sm hover:bg-[#0E0868] transition-colors"
            >
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.impact.learnOperationBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#0077CC]/10 text-[#0077CC] border border-[#0077CC]/30 font-bold text-sm hover:bg-[#0077CC] hover:text-white transition-colors"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.impact.scanAnotherBtn}</span>
            </button>
          </div>
        </section>

        {/* 6. Personal Donation Total & Contributors List */}
        <ContributorsSection language={language} impactState={impactState} />
      </div>
    </div>
  );
};
