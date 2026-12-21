import React, { lazy, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import './App.css';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { SystemAnalyzing } from './pages/SystemAnalyzing';
import { ServerMaintenance } from './pages/ServerMaintenance';
import { BlockedPage } from './pages/BlockedPage';
import { Home } from './pages/Dashboard/Home';
import { Search } from './pages/Dashboard/Search';
import { BallAnalysis } from './pages/Dashboard/BallAnalysis';
import { Generate } from './pages/Dashboard/Generate';
import { Analyze } from './pages/Dashboard/Analyze';
import { History } from './pages/Dashboard/History';
import { Support } from './pages/Dashboard/Support';
import { EditorialHubPage } from './pages/Public/EditorialHubPage';
import { EditorialArticlePage } from './pages/Public/EditorialArticlePage';
import { LegalPolicyPage } from './pages/Public/LegalPolicyPage';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AuthRequiredModal } from './components/AuthRequiredModal';
import { AchievementToast } from './components/Workspace/BadgeEmblem';
import { dispatchOpenLiveLounge } from './components/Lounge/liveLoungeEvents';
import { VerifySignup } from './pages/Auth/VerifySignup';
import { Restore } from './pages/Auth/Restore';
import { WithdrawConfirm } from './pages/Auth/WithdrawConfirm';
import { LoginPage } from './pages/Auth/LoginPage';
import { SignupRequestPage } from './pages/Auth/SignupRequestPage';
import { ResetPasswordRequestPage } from './pages/Auth/ResetPasswordRequestPage';
import { ResetPasswordPage } from './pages/Auth/ResetPasswordPage';
import { HacttoShortsHeadlessRenderer } from './remotion/HacttoShortsHeadlessRenderer';

function lazyNamed<T extends Record<string, React.ComponentType<object>>>(
  loader: () => Promise<T>,
  exportName: keyof T,
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}

// Heavy non-core routes split on demand (core flows remain statically bundled for 0ms transitions)
const Locations = lazyNamed(
  () => import('./pages/Dashboard/Locations'),
  'Locations',
);
const Stats = lazyNamed(() => import('./pages/Dashboard/Stats'), 'Stats');
const AnalysisCharts = lazyNamed(
  () => import('./pages/Dashboard/AnalysisCharts'),
  'AnalysisCharts',
);
const AnomalyDetection = lazyNamed(
  () => import('./pages/Dashboard/AnomalyDetection'),
  'AnomalyDetection',
);
const WeatherPatterns = lazyNamed(
  () => import('./pages/Dashboard/WeatherPatterns'),
  'WeatherPatterns',
);
const LotteryDraw = lazyNamed(
  () => import('./pages/Dashboard/LotteryDraw'),
  'LotteryDraw',
);
const Minigame = lazyNamed(
  () => import('./pages/Dashboard/Minigame'),
  'Minigame',
);
const Board = lazyNamed(() => import('./pages/Dashboard/Board'), 'Board');
const Ledger = lazyNamed(() => import('./pages/Dashboard/Ledger'), 'Ledger');
const Backtest = lazyNamed(
  () => import('./pages/Dashboard/Backtest'),
  'Backtest',
);
const AdminPage = lazyNamed(
  () => import('./pages/Dashboard/AdminPage'),
  'AdminPage',
);

const PUBLIC_STATIC_PREFIXES = [
  '/about',
  '/algorithms',
  '/guide',
  '/faq',
  '/terms',
  '/privacy',
  '/refund',
];

function isPublicStaticRoute(pathname: string): boolean {
  return PUBLIC_STATIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function LegacyLoungeRedirect() {
  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const roomSlug = params.get('room');
    window.setTimeout(() => {
      dispatchOpenLiveLounge(roomSlug);
    }, 120);
  }, [location.search]);
  return <Navigate to="/home" replace />;
}

function LegacyMyReportRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const isAchievements = params.get('tab') === 'achievements';
  useEffect(() => {
    if (isAchievements) {
      window.setTimeout(() => {
        window.dispatchEvent(new Event('hactto:open-profile-achievements'));
      }, 120);
    }
  }, [isAchievements]);
  return (
    <Navigate to={isAchievements ? '/home' : '/ledger?tab=recap'} replace />
  );
}

function AppContent() {
  const location = useLocation();
  const {
    loading,
    isAdminMode,
    showAdminModal,
    setShowAdminModal,
    setAdminError,
    setAlert,
    isSystemAnalyzing,
    isBlockedUser,
    isServerDown,
    recoveryKey,
  } = useApp();

  // Scroll to top on route navigation (e.g. footer editorial/policy links)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  // Global hotkey listener for Admin Auth modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isModifier = e.metaKey || e.ctrlKey;
      const isHKey =
        e.code === 'KeyH' || e.key?.toLowerCase() === 'h' || e.key === 'ㅗ';

      // Trigger on Cmd+Shift+H (Mac) or Ctrl+Shift+H (Windows)
      if (isModifier && e.shiftKey && isHKey) {
        e.preventDefault();
        e.stopPropagation();
        setShowAdminModal(!showAdminModal);
        setAdminError('');
        setAlert(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [showAdminModal, setAdminError, setAlert, setShowAdminModal]);

  const isAdminRoute = location.pathname.startsWith('/system');
  const isStaticPublic = isPublicStaticRoute(location.pathname);

  if (isServerDown && !isAdminMode && !isAdminRoute && !isStaticPublic) {
    return (
      <>
        <ServerMaintenance />
        <AdminAuthModal
          isOpen={showAdminModal}
          onClose={() => {
            setShowAdminModal(false);
            setAdminError('');
            setAlert(null);
          }}
        />
      </>
    );
  }

  if (loading && !isStaticPublic) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas text-muted">
        <div className="spinner !m-0" />
        <span className="text-sm font-medium">데이터를 불러오고 있어요...</span>
      </div>
    );
  }

  if (isBlockedUser && !isAdminMode) {
    return (
      <>
        <BlockedPage />
        <AdminAuthModal
          isOpen={showAdminModal}
          onClose={() => {
            setShowAdminModal(false);
            setAdminError('');
            setAlert(null);
          }}
        />
      </>
    );
  }

  if (isSystemAnalyzing) {
    return (
      <>
        <SystemAnalyzing />
        <AdminAuthModal
          isOpen={showAdminModal}
          onClose={() => {
            setShowAdminModal(false);
            setAdminError('');
            setAlert(null);
          }}
        />
      </>
    );
  }

  return (
    <>
      {/* Subtle Modern Aurora Mesh Background */}
      <div className="bg-ambient" />

      <Routes key={recoveryKey}>
        <Route path="/" element={<Navigate to="/home" replace />} />

        {/* Auth routes */}
        <Route path="/auth/verify" element={<VerifySignup />} />
        <Route path="/auth/restore" element={<Restore />} />
        <Route path="/auth/withdraw/confirm" element={<WithdrawConfirm />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupRequestPage />} />
        <Route
          path="/reset-password-request"
          element={<ResetPasswordRequestPage />}
        />

        {/* User Service Dashboard pages wrapped in Modern Full-Screen Layout */}
        <Route element={<Layout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/ledger" element={<Ledger />} />
          <Route
            path="/portfolio"
            element={<Navigate to="/ledger" replace />}
          />
          <Route path="/backtest" element={<Backtest />} />
          <Route path="/my-report" element={<LegacyMyReportRedirect />} />
          <Route path="/search" element={<Search />} />
          <Route path="/locations" element={<Locations />} />
          <Route path="/ball-analysis" element={<BallAnalysis />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/analysis-charts" element={<AnalysisCharts />} />
          <Route path="/anomaly-detection" element={<AnomalyDetection />} />
          <Route path="/weather-patterns" element={<WeatherPatterns />} />
          <Route path="/generate" element={<Generate />} />
          <Route path="/analyze" element={<Analyze />} />
          <Route path="/draw" element={<LotteryDraw />} />
          <Route path="/minigame" element={<Minigame />} />
          <Route path="/history" element={<History />} />
          <Route path="/lounge" element={<LegacyLoungeRedirect />} />
          <Route path="/board" element={<Board />} />
          <Route path="/support" element={<Support />} />
          <Route
            path="/about"
            element={<EditorialArticlePage fixedSlug="about" />}
          />
          <Route
            path="/faq"
            element={<EditorialArticlePage fixedSlug="faq" />}
          />
          <Route
            path="/algorithms"
            element={<EditorialHubPage category="algorithms" />}
          />
          <Route path="/algorithms/:slug" element={<EditorialArticlePage />} />
          <Route
            path="/guide"
            element={<EditorialHubPage category="guides" />}
          />
          <Route path="/guide/:slug" element={<EditorialArticlePage />} />
          <Route path="/terms" element={<LegalPolicyPage type="terms" />} />
          <Route path="/privacy" element={<LegalPolicyPage type="privacy" />} />
          <Route path="/refund" element={<LegalPolicyPage type="refund" />} />
          <Route path="/system" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>
      </Routes>

      {/* Secret admin auth modal */}
      <AdminAuthModal
        isOpen={showAdminModal}
        onClose={() => {
          setShowAdminModal(false);
          setAdminError('');
          setAlert(null);
        }}
      />
      <AuthRequiredModal />
      <AchievementToast />
    </>
  );
}

export function App() {
  if (
    typeof window !== 'undefined' &&
    window.location.search.includes('shortsRenderMode=1')
  ) {
    return <HacttoShortsHeadlessRenderer />;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <AppProvider>
          <Router>
            <AppContent />
          </Router>
        </AppProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
