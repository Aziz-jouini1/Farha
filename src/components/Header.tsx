import React from 'react';
import { Globe, Heart, Info, LogOut } from 'lucide-react';
import type { AuthUser, Language, Screen } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import { SosLogo } from './SosLogo';

interface HeaderProps {
  language: Language;
  currentScreen: Screen;
  currentUser: AuthUser | null;
  myTotalDt?: number;
  onOpenOperation: () => void;
  onLogoClick: () => void;
  onLogout: () => void;
  onToggleLanguage: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  currentScreen,
  currentUser,
  myTotalDt,
  onOpenOperation,
  onLogoClick,
  onLogout,
  onToggleLanguage,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <header className="sticky top-0 z-40 bg-[#00AEEF] text-[#0E0868] border-b border-[#0E0868]/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Official SOS Logo */}
        <button
          type="button"
          onClick={onLogoClick}
          className="flex items-center text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0868] rounded-lg min-h-[44px]"
          aria-label={t.brandName}
        >
          <SosLogo />
        </button>

        {/* Zone 2: Info link + prominent donor nickname */}
        <div className="flex items-center gap-4 sm:gap-6 font-bold text-[#0E0868] min-w-0">
          <button
            type="button"
            onClick={onOpenOperation}
            className={`hidden md:inline-flex items-center gap-1.5 py-2 text-sm whitespace-nowrap shrink-0 hover:underline underline-offset-4 ${
              currentScreen === 'operation' ? 'underline decoration-2' : 'opacity-90 hover:opacity-100'
            }`}
          >
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.nav.operation}</span>
          </button>
          {currentUser && (
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-title text-lg sm:text-2xl font-extrabold text-[#0E0868] truncate max-w-[120px] sm:max-w-[200px]">
                {currentUser.name}
              </span>
              {typeof myTotalDt === 'number' && (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 text-[#0E0868] text-xs sm:text-sm font-extrabold tabular-nums whitespace-nowrap shadow-xs"
                  title={t.nav.myDonations}
                >
                  <Heart className="w-3.5 h-3.5 text-[#C82A45] fill-[#C82A45] shrink-0" aria-hidden="true" />
                  <span>{myTotalDt} DT</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Zone 3: Language Toggle + Logout when authenticated */}
        <div className="flex items-center gap-2 shrink-0">
          {currentUser && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-full bg-[#0E0868]/10 text-[#0E0868] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 hover:bg-[#0E0868] hover:text-white transition-colors"
              title={t.nav.logout}
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.nav.logout}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#0077CC] text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 hover:bg-[#0E0868] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E0868]"
            aria-label="Switch language FR / AR"
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'fr' ? 'FR / العربية' : 'العربية / FR'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
