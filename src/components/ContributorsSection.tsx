import React from 'react';
import { Heart, Users } from 'lucide-react';
import type { ImpactState, Language } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface ContributorsSectionProps {
  language: Language;
  impactState: ImpactState;
}

export const ContributorsSection: React.FC<ContributorsSectionProps> = ({
  language,
  impactState,
}) => {
  const t = TRANSLATIONS[language];
  const myTotalDt = impactState.myDonations?.totalDt ?? 0;
  const myCount = impactState.myDonations?.donationsCount ?? 0;
  const contributors = impactState.contributors ?? [];

  return (
    <section
      className="rounded-3xl bg-white/92 backdrop-blur-xl border border-white/80 p-6 sm:p-8 space-y-6 shadow-lg"
      aria-labelledby="contributors-heading"
    >
      {/* Personal Donation Summary */}
      {impactState.myDonations && (
        <div className="rounded-2xl bg-[#0E0868] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 text-[#C82A45] fill-[#C82A45]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#00AEEF]">{t.impact.myTotalLabel}</p>
              <p className="text-xs sm:text-sm text-white/85 tabular-nums">
                {myCount} {t.impact.myDonationsCount}
              </p>
            </div>
          </div>
          <p className="font-title text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {myTotalDt} DT
          </p>
        </div>
      )}

      {/* Contributors Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#00AEEF]/15 flex items-center justify-center text-[#0077CC] shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="contributors-heading"
              className="font-title text-xl sm:text-2xl font-extrabold text-[#0E0868]"
            >
              {t.impact.contributorsTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#232323]/75">
              {t.impact.contributorsSubtitle}
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-[#0077CC] whitespace-nowrap">
          {t.impact.demoBadge}
        </span>
      </div>

      {/* Contributors List */}
      <div className="divide-y divide-[#0E0868]/10 rounded-2xl border border-[#0E0868]/10 bg-[#F8FAFC]/80 overflow-hidden">
        {contributors.map((contributor, index) => (
          <div
            key={contributor.id}
            className={`flex items-center justify-between gap-3 px-4 py-3 ${
              contributor.isCurrentUser ? 'bg-[#00AEEF]/12' : ''
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-title text-sm font-extrabold tabular-nums shrink-0 ${
                  contributor.isCurrentUser
                    ? 'bg-[#0077CC] text-white'
                    : index === 0
                    ? 'bg-[#0E0868] text-white'
                    : 'bg-[#0E0868]/10 text-[#0E0868]'
                }`}
              >
                #{index + 1}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm sm:text-base text-[#0E0868] truncate">
                    {contributor.name}
                  </span>
                  {contributor.isCurrentUser && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0077CC] text-white text-[11px] font-bold">
                      {t.impact.youBadge}
                    </span>
                  )}
                  {contributor.isDemo && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0E0868]/8 text-[#0E0868]/70 text-[11px] font-bold">
                      {t.impact.demoContributorBadge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#232323]/70 tabular-nums">
                  {contributor.donationsCount} {t.impact.ticketsLabel}
                </p>
              </div>
            </div>

            <span className="font-title text-base sm:text-lg font-extrabold text-[#0E0868] tabular-nums whitespace-nowrap">
              {contributor.totalDt} DT
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
