import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Info, LogIn, UserPlus } from 'lucide-react';
import type { AuthUser, Language, Screen } from '../types';
import { TRANSLATIONS } from '../i18n/translations';
import {
  StepCheckoutIcon,
  StepUploadIcon,
  StepHeartImpactIcon,
} from './CauseIllustrations';

interface WelcomeScreenProps {
  language: Language;
  onLoginSuccess: (token: string, user: AuthUser) => void;
  onNavigate: (screen: Screen) => void;
}

const GoogleIcon: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.7-4.9 6.8-4.9Z"
    />
  </svg>
);

const FacebookIcon: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M22.7 0H1.3C.6 0 0 .6 0 1.3v21.3C0 23.4.6 24 1.3 24H12.8v-9.3H9.7v-3.6h3.1V8.4c0-3.1 1.9-4.8 4.7-4.8 1.3 0 2.5.1 2.8.1v3.3h-1.9c-1.5 0-1.8.7-1.8 1.8v2.3h3.6l-.5 3.6h-3.1V24h6.1c.7 0 1.3-.6 1.3-1.3V1.3C24 .6 23.4 0 22.7 0Z"
    />
  </svg>
);

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  onLoginSuccess,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthPending, setOauthPending] = useState<'google' | 'facebook' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost')) {
        return;
      }

      const payload = event.data as {
        type?: string;
        exchangeCode?: string;
      };

      if (payload?.type === 'OAUTH_AUTH_ERROR') {
        setOauthPending(null);
        setErrorMsg(t.auth.oauthFailed);
        return;
      }

      if (payload?.type === 'OAUTH_AUTH_SUCCESS' && payload.exchangeCode) {
        try {
          const res = await fetch('/api/auth/oauth/exchange', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ exchangeCode: payload.exchangeCode }),
          });

          const data = (await res.json()) as { token?: string; user?: AuthUser };
          if (!res.ok || !data.token || !data.user) {
            setErrorMsg(t.auth.oauthFailed);
            setOauthPending(null);
            return;
          }

          setOauthPending(null);
          onLoginSuccess(data.token, data.user);
        } catch {
          setOauthPending(null);
          setErrorMsg(t.auth.oauthFailed);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onLoginSuccess, t.auth.oauthFailed]);

  const handleOAuthConnect = async (provider: 'google' | 'facebook') => {
    setErrorMsg(null);
    setOauthPending(provider);

    try {
      const res = await fetch(`/api/auth/oauth/${provider}/url`);
      const data = (await res.json()) as { url?: string; errorCode?: string };

      if (!res.ok || !data.url) {
        setOauthPending(null);
        setErrorMsg(
          data.errorCode === 'OAUTH_NOT_CONFIGURED'
            ? t.auth.oauthNotConfigured
            : t.auth.oauthFailed
        );
        return;
      }

      const popup = window.open(data.url, 'oauth_popup', 'width=600,height=700');
      if (!popup) {
        setOauthPending(null);
        setErrorMsg(t.auth.popupBlocked);
      }
    } catch {
      setOauthPending(null);
      setErrorMsg(t.auth.oauthFailed);
    }
  };

  const mapAuthError = (errorCode?: string): string => {
    switch (errorCode) {
      case 'INVALID_LOGIN':
        return t.auth.errorInvalidLogin;
      case 'EMAIL_ALREADY_EXISTS':
        return t.auth.errorEmailExists;
      case 'INVALID_CREDENTIALS_FORMAT':
      case 'INVALID_INPUT':
        return t.auth.errorInvalidFormat;
      default:
        return t.auth.errorGeneric;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        token?: string;
        user?: AuthUser;
        errorCode?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(mapAuthError(data.errorCode));
        setIsSubmitting(false);
        return;
      }

      onLoginSuccess(data.token, data.user);
    } catch {
      setErrorMsg(t.auth.errorGeneric);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      {/* Page 1: Full-Bleed Campaign Photo Background with White Frosted Blur Connection Card */}
      <section className="relative rounded-3xl overflow-hidden shadow-xl min-h-[600px] lg:min-h-[660px] flex items-center bg-[#0E0868]">
        {/* Big Background Campaign Photo */}
        <img
          src="/assets/aistudio/e27b0f6c-a009-408f-9eed-d05f09492d66_b6489794.jpg"
          alt={t.welcome.posterCaption}
          className="absolute inset-0 w-full h-full object-cover object-center"
          referrerPolicy="no-referrer"
        />

        {/* Measured Night Navy contrast scrim so text stays legible while the background photo shines */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0E0868]/90 via-[#0E0868]/55 to-[#0E0868]/45 lg:bg-gradient-to-r lg:from-[#0E0868]/90 lg:via-[#0E0868]/50 lg:to-[#0E0868]/25"
        />

        {/* Foreground Content Grid */}
        <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 items-center gap-8 p-6 sm:p-10 lg:p-12">
          {/* Left/Start Column: Welcome Copy */}
          <div className="lg:col-span-6 space-y-5 text-white">
            <p className="text-xs sm:text-sm font-bold text-[#00AEEF] tracking-wide">
              {t.stepsProgress.step1} {' · '} {t.welcome.kicker}
            </p>

            <h1 className="font-title text-3xl sm:text-5xl font-extrabold leading-tight text-balance drop-shadow-sm">
              {t.welcome.title}
            </h1>

            <p className="text-base sm:text-lg text-white/95 leading-relaxed max-w-xl">
              {t.welcome.subtitle}
            </p>

            <p className="text-sm text-white/85 leading-relaxed max-w-md">
              {t.auth.helperNote}
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('operation')}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-full bg-[#0077CC] text-white text-sm sm:text-base font-bold hover:bg-[#0E0868] transition-colors shadow-md"
              >
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.welcome.ctaSecondary}</span>
              </button>
            </div>
          </div>

          {/* Right/End Column: White Blur (Frosted Glass) Connection Card */}
          <div className="lg:col-span-6 lg:ps-6 flex justify-center lg:justify-end">
            <div className="w-full max-w-md rounded-3xl bg-white/80 backdrop-blur-xl border border-white/80 text-[#232323] p-6 sm:p-8 shadow-2xl space-y-5">
              {/* Segmented Tab Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/70 rounded-xl border border-[#0E0868]/10">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                    mode === 'login'
                      ? 'bg-[#0077CC] text-white shadow-sm'
                      : 'text-[#0E0868] hover:bg-white'
                  }`}
                >
                  {t.auth.tabLogin}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] rounded-lg text-sm font-bold transition-colors ${
                    mode === 'register'
                      ? 'bg-[#0077CC] text-white shadow-sm'
                      : 'text-[#0E0868] hover:bg-white'
                  }`}
                >
                  {t.auth.tabRegister}
                </button>
              </div>

              {/* Social OAuth Options (Gmail / Google & Facebook) */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleOAuthConnect('google')}
                  disabled={oauthPending !== null || isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-3 min-h-[48px] px-5 py-2.5 rounded-full bg-white text-[#0E0868] border border-[#0E0868]/20 text-sm font-bold hover:bg-[#F8FAFC] transition-colors shadow-sm disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>{t.auth.continueWithGoogle}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleOAuthConnect('facebook')}
                  disabled={oauthPending !== null || isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-3 min-h-[48px] px-5 py-2.5 rounded-full bg-[#0077CC] text-white text-sm font-bold hover:bg-[#0E0868] transition-colors shadow-sm disabled:opacity-60"
                >
                  <FacebookIcon />
                  <span>{t.auth.continueWithFacebook}</span>
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3 text-xs font-bold text-[#0E0868]/70">
                <div className="h-px flex-1 bg-[#0E0868]/15" />
                <span>{t.auth.orSeparator}</span>
                <div className="h-px flex-1 bg-[#0E0868]/15" />
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-bold text-[#0E0868]"
                    >
                      {t.auth.nameLabel}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t.auth.namePlaceholder}
                      className="w-full min-h-[44px] px-4 rounded-xl border border-[#0E0868]/20 bg-white/90 text-[#232323] text-base focus:outline-2 focus:outline-[#0077CC]"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-bold text-[#0E0868]"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.auth.emailPlaceholder}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[#0E0868]/20 bg-white/90 text-[#232323] text-base focus:outline-2 focus:outline-[#0077CC]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-bold text-[#0E0868]"
                  >
                    {t.auth.passwordLabel}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.auth.passwordPlaceholder}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[#0E0868]/20 bg-white/90 text-[#232323] text-base focus:outline-2 focus:outline-[#0077CC]"
                  />
                </div>

                {errorMsg && (
                  <p className="text-sm font-bold text-[#C82A45]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || oauthPending !== null}
                  className="w-full inline-flex items-center justify-center gap-2.5 min-h-[50px] px-6 py-3 rounded-full bg-[#0077CC] text-white text-base font-bold hover:bg-[#0E0868] transition-colors shadow-sm disabled:opacity-60"
                >
                  {mode === 'login' ? (
                    <LogIn className="w-5 h-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isSubmitting
                      ? t.auth.submitting
                      : mode === 'login'
                      ? t.auth.submitLogin
                      : t.auth.submitRegister}
                  </span>
                  <ArrowIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Illustrated Explanation */}
      <section className="space-y-6" aria-labelledby="steps-heading">
        <h2
          id="steps-heading"
          className="font-title text-2xl sm:text-3xl font-extrabold text-[#0E0868] text-center"
        >
          {t.welcome.stepsTitle}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {t.welcome.steps.map((step, index) => {
            const Icon =
              index === 0
                ? StepCheckoutIcon
                : index === 1
                ? StepUploadIcon
                : StepHeartImpactIcon;

            return (
              <div
                key={step.title}
                className="rounded-2xl bg-white border border-[#0E0868]/10 p-6 sm:p-7 flex flex-col items-start gap-4 shadow-sm"
              >
                <Icon className="w-14 h-14 shrink-0" />
                <div className="space-y-2">
                  <h3 className="font-title text-lg font-bold text-[#0E0868]">
                    {step.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#232323]/85 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
