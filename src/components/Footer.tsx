import React from 'react';
import type { Language } from '../types';
import { TRANSLATIONS } from '../i18n/translations';

interface FooterProps {
  language: Language;
}

export const Footer: React.FC<FooterProps> = ({ language }) => {
  const t = TRANSLATIONS[language];

  return (
    <footer className="relative z-20 mt-16 border-t border-[#0E0868]/10 bg-white py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto text-center">
        <p className="text-xs sm:text-sm text-[#232323]/80 max-w-2xl mx-auto leading-relaxed">
          {t.footer.privacyNote}
        </p>
      </div>
    </footer>
  );
};
