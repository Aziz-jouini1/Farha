import { useEffect, useState } from 'react';
import type { ActiveReceipt, AuthUser, ImpactState, Language, Screen } from './types';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { WelcomeScreen } from './components/WelcomeScreen';
import { UploadScreen } from './components/UploadScreen';
import { ImpactScreen } from './components/ImpactScreen';
import { OperationPage } from './components/OperationPage';
import { ThankYouModal } from './components/ThankYouModal';

const FALLBACK_IMPACT_STATE: ImpactState = {
  demoTotalsByCause: {
    pens: 420,
    books: 680,
    backpacks: 540,
    clothes_tablets: 390,
    school_bus: 1450,
  },
  demoTotalCollectiveDt: 3480,
  demoCollectiveGoalDt: 5000,
  demoBusGoalDt: 4000,
  demoDonorCount: 1284,
  milestones: [
    { id: 'pens', thresholdDt: 500, unlocked: true },
    { id: 'books', thresholdDt: 1200, unlocked: true },
    { id: 'backpacks', thresholdDt: 2200, unlocked: true },
    { id: 'clothes_tablets', thresholdDt: 3200, unlocked: true },
    { id: 'school_bus', thresholdDt: 4500, unlocked: false },
  ],
  contributors: [],
};

export default function App() {
  const [language, setLanguage] = useState<Language>('fr');
  const [screen, setScreen] = useState<Screen>('login');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ActiveReceipt | null>(null);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [impactState, setImpactState] = useState<ImpactState>(FALLBACK_IMPACT_STATE);

  // Sync HTML lang & dir attributes for full RTL support
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  // Fetch collective impact & logged-in user's donation summary from Express backend
  useEffect(() => {
    let active = true;
    fetch('/api/impact', {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ImpactState | null) => {
        if (active && data) {
          setImpactState(data);
        }
      })
      .catch(() => {
        // Keep baseline fallback state silently if offline
      });
    return () => {
      active = false;
    };
  }, [authToken]);

  const handleNavigate = (nextScreen: Screen) => {
    if ((nextScreen === 'upload' || nextScreen === 'impact') && !authToken) {
      setScreen('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setCurrentUser(user);
    setScreen('upload');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setActiveReceipt(null);
    setShowThankYouModal(false);
    setScreen('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReceiptReady = (receipt: ActiveReceipt) => {
    setActiveReceipt(receipt);
    setScreen('impact');
    setShowThankYouModal(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#232323]">
      <Header
        language={language}
        currentScreen={screen}
        currentUser={currentUser}
        myTotalDt={impactState.myDonations?.totalDt}
        onOpenOperation={() => handleNavigate('operation')}
        onLogoClick={() => handleNavigate(authToken ? 'upload' : 'login')}
        onLogout={handleLogout}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'fr' ? 'ar' : 'fr'))}
      />

      <main className="flex-1">
        {screen === 'login' && (
          <WelcomeScreen
            language={language}
            onLoginSuccess={handleLoginSuccess}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'upload' && authToken && (
          <UploadScreen
            language={language}
            authToken={authToken}
            impactState={impactState}
            onUnauthorized={handleLogout}
            onReceiptReady={handleReceiptReady}
          />
        )}

        {screen === 'impact' && authToken && activeReceipt && (
          <ImpactScreen
            language={language}
            authToken={authToken}
            receipt={activeReceipt}
            impactState={impactState}
            onUnauthorized={handleLogout}
            onImpactUpdated={setImpactState}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'impact' && authToken && !activeReceipt && (
          <UploadScreen
            language={language}
            authToken={authToken}
            impactState={impactState}
            onUnauthorized={handleLogout}
            onReceiptReady={handleReceiptReady}
          />
        )}

        {screen === 'operation' && (
          <OperationPage
            language={language}
            isAuthenticated={Boolean(authToken)}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <Footer language={language} />

      <ThankYouModal
        open={showThankYouModal && activeReceipt !== null}
        amountDt={activeReceipt?.amountDt ?? 1}
        isSample={activeReceipt?.isSample ?? false}
        language={language}
        onClose={() => {
          setShowThankYouModal(false);
          requestAnimationFrame(() => {
            document.getElementById('choice-section')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          });
        }}
      />
    </div>
  );
}
