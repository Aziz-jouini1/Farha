import React from 'react';

interface SosLogoProps {
  className?: string;
}

/**
 * Official SOS Villages d'Enfants Tunisie logo (unchanged, never recolored)
 * paired with the Farha · فرحة brand title.
 */
export const SosLogo: React.FC<SosLogoProps> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 shrink-0 ${className}`}>
      <div className="relative w-11 h-9 rounded-xl overflow-hidden shrink-0">
        <img
          src="/assets/aistudio/image_c3ff63d7.png"
          alt="SOS Villages d'Enfants Tunisie"
          className="absolute max-w-none w-[57px] h-[56px] -left-[10px] -top-[6px]"
          referrerPolicy="no-referrer"
        />
      </div>
      <div className="flex flex-col leading-tight text-start">
        <span className="font-title font-extrabold text-base sm:text-lg tracking-tight text-[#0E0868] whitespace-nowrap">
          Farha · فرحة
        </span>
        <span className="hidden sm:block text-[11px] font-bold text-[#0E0868]/80 whitespace-nowrap">
          SOS Villages d&apos;Enfants Tunisie
        </span>
      </div>
    </div>
  );
};
