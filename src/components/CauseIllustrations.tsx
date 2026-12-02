import React from 'react';
import type { CauseId } from '../types';

interface IconProps {
  className?: string;
}

export const StepCheckoutIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="8" y="10" width="34" height="44" rx="6" fill="#FFFFFF" stroke="#0E0868" strokeWidth="2.5" />
    <path d="M15 21H35M15 29H31M15 37H27" stroke="#00AEEF" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="44" cy="42" r="12" fill="#00AEEF" stroke="#0E0868" strokeWidth="2.5" />
    <path d="M44 36V48M39 41.5L44 36L49 41.5" stroke="#0E0868" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const StepUploadIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <rect x="16" y="8" width="32" height="48" rx="7" fill="#FFFFFF" stroke="#0E0868" strokeWidth="2.5" />
    <rect x="22" y="16" width="20" height="24" rx="3" fill="#F8FAFC" stroke="#00AEEF" strokeWidth="2" />
    <path d="M32 34V22M27 27L32 22L37 27" stroke="#0077CC" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="32" cy="48" r="2.2" fill="#0E0868" />
  </svg>
);

export const StepHeartImpactIcon: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
    <circle cx="32" cy="32" r="24" fill="#00AEEF" fillOpacity="0.16" />
    <path
      d="M32 49C32 49 14 37.5 14 24.5C14 19.2 18.2 15 23.5 15C26.9 15 29.9 16.8 32 19.6C34.1 16.8 37.1 15 40.5 15C45.8 15 50 19.2 50 24.5C50 37.5 32 49 32 49Z"
      fill="#C82A45"
    />
    <path d="M25 25.5C25 23.5 26.5 22 28.5 22" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const CauseIllustration: React.FC<{ cause: CauseId; className?: string }> = ({
  cause,
  className = 'w-14 h-14',
}) => {
  switch (cause) {
    case 'pens':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="14" fill="#00AEEF" fillOpacity="0.14" />
          <path
            d="M21 43L25 27L39 13C40.6 11.4 43.4 11.4 45 13L51 19C52.6 20.6 52.6 23.4 51 25L37 39L21 43Z"
            fill="#00AEEF"
            stroke="#0E0868"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M35 17L47 29" stroke="#0E0868" strokeWidth="2.4" />
          <path d="M21 43L26 38" stroke="#0E0868" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'books':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="14" fill="#00AEEF" fillOpacity="0.14" />
          <rect x="16" y="18" width="15" height="28" rx="3" fill="#0077CC" stroke="#0E0868" strokeWidth="2.3" />
          <rect x="31" y="18" width="17" height="28" rx="3" fill="#FFFFFF" stroke="#0E0868" strokeWidth="2.3" />
          <path d="M35 25H44M35 31H44M35 37H41" stroke="#00AEEF" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M21 24V40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'backpacks':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="14" fill="#00AEEF" fillOpacity="0.14" />
          <path d="M26 20V16C26 13.8 28.2 12 32 12C35.8 12 38 13.8 38 16V20" stroke="#0E0868" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="18" y="20" width="28" height="30" rx="8" fill="#0077CC" stroke="#0E0868" strokeWidth="2.4" />
          <rect x="23" y="32" width="18" height="12" rx="4" fill="#00AEEF" stroke="#0E0868" strokeWidth="2" />
          <path d="M27 26H37" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'clothes_tablets':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="14" fill="#00AEEF" fillOpacity="0.14" />
          <path
            d="M15 22L22 16H27C27.8 18.2 29.7 19.5 32 19.5C34.3 19.5 36.2 18.2 37 16H42L49 22L45 29L41 27V46H23V27L19 29L15 22Z"
            fill="#FFFFFF"
            stroke="#0E0868"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <rect x="27" y="28" width="12" height="15" rx="2.5" fill="#00AEEF" stroke="#0E0868" strokeWidth="2" />
          <circle cx="33" cy="40" r="1.2" fill="#0E0868" />
        </svg>
      );
    case 'school_bus':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="14" fill="#00AEEF" fillOpacity="0.14" />
          <rect x="14" y="18" width="36" height="24" rx="6" fill="#00AEEF" stroke="#0E0868" strokeWidth="2.4" />
          <rect x="18" y="22" width="11" height="9" rx="2" fill="#FFFFFF" stroke="#0E0868" strokeWidth="1.8" />
          <rect x="32" y="22" width="13" height="9" rx="2" fill="#FFFFFF" stroke="#0E0868" strokeWidth="1.8" />
          <circle cx="22" cy="44" r="4.5" fill="#0E0868" />
          <circle cx="22" cy="44" r="1.8" fill="#FFFFFF" />
          <circle cx="42" cy="44" r="4.5" fill="#0E0868" />
          <circle cx="42" cy="44" r="1.8" fill="#FFFFFF" />
          <path d="M16 36H48" stroke="#0E0868" strokeWidth="2" />
        </svg>
      );
  }
};
