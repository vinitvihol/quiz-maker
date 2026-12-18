import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  Activity,
  Compass,
  History as HistoryIcon,
  LogIn,
  LogOut,
  Play,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useAuth } from './lib/useAuth';
import AuthModal from './components/AuthModal';
import CreateQuizModal from './components/CreateQuizModal';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import Leaderboard from './pages/Leaderboard';
import PlayQuiz from './pages/PlayQuiz';
import {
  ActionSpiral,
  OriginMenu,
  SearchExpand,
  TapPillTabs,
} from './components/motion';

const NAV_TABS = [
  { value: '/', label: 'Overview', icon: Compass },
  { value: '/play/new', label: 'Play', icon: Play },
  { value: '/history', label: 'History', icon: HistoryIcon },
  { value: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading: authLoading, continueAsGuest, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isDashboard = location.pathname === '/';

  const activeNav = useMemo(() => {
    if (
      location.pathname.startsWith('/play') ||
      location.pathname.startsWith('/challenge')
    ) {
      return '/play/new';
    }
    if (location.pathname.startsWith('/history')) return '/history';
    if (location.pathname.startsWith('/leaderboard')) return '/leaderboard';
    return '/';
  }, [location.pathname]);

  const handleGuestStart = async (close) => {
    setAuthBusy(true);
    try {
      await continueAsGuest();
      close?.();
    } catch {
      // Ignore if backend is offline
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EFEAE4] p-2.5 sm:p-5 md:p-7">
      <div className="relative mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-7xl flex-col overflow-hidden rounded-[28px] border-2 border-[#0F0C0A] bg-[#FAF5EF] shadow-[0_24px_60px_rgba(15,12,10,0.08)]">
        {/* Sunset radial mesh behind top shell */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[440px] overflow-hidden">
          <div className="sunset-aura absolute -inset-x-10 -top-16 h-[480px]" />
        </div>

        {/* Editorial Top Bar */}
        <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#0F0C0A]/10 px-4 py-3.5 sm:px-7">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0F0C0A] bg-[#0F0C0A] text-[#FAF5EF] transition-transform group-hover:scale-105">
              <Activity className="h-4 w-4 text-[#F05A28]" />
            </span>
            <div className="text-left leading-tight">
              <span className="block font-display text-sm font-extrabold tracking-tight text-[#0F0C0A]">
                Quiz Studio
              </span>
              <span className="block text-[11px] font-medium text-[#7A726A]">
                Editorial Telemetry
              </span>
            </div>
          </button>

          <div className="order-3 w-full overflow-x-auto pb-1 md:order-2 md:w-auto md:pb-0 flex justify-center">
            <TapPillTabs
              layoutId="main-nav-pill"
              value={activeNav}
              onChange={(path) => navigate(path)}
              tabs={NAV_TABS}
            />
          </div>

          <div className="order-2 flex items-center gap-2 md:order-3">
            <SearchExpand
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={(q) => {
                if (q.trim() && location.pathname.startsWith('/play')) {
                  navigate('/');
                }
              }}
            />

            <OriginMenu
              origin="top-right"
              align="right"
              trigger={
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#0F0C0A]/15 bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F0C0A] hover:border-[#0F0C0A] transition-colors cursor-pointer"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD2B8] text-[#0F0C0A]">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {authLoading
                      ? 'Checking…'
                      : user
                        ? user.displayName
                        : 'Guest / Sign In'}
                  </span>
                </button>
              }
            >
              {({ close }) => (
                <div className="space-y-1.5 p-1">
                  <div className="border-b border-[#0F0C0A]/10 px-2 pb-2">
                    <p className="text-xs font-bold text-[#0F0C0A]">
                      {user ? user.displayName : 'Not signed in'}
                    </p>
                    <p className="text-[11px] text-[#7A726A] truncate">
                      {user
                        ? user.isGuest
                          ? 'Temporary guest session'
                          : user.email
                        : 'Sign in or start a guest pass'}
                    </p>
                  </div>

                  {user ? (
                    <>
                      {user.isGuest && (
                        <button
                          type="button"
                          onClick={() => {
                            close();
                            setAuthModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#0F0C0A] hover:bg-[#FAF5EF] cursor-pointer"
                        >
                          <LogIn className="h-3.5 w-3.5 text-[#F05A28]" />
                          Upgrade to Account
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          close();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#F05A28] hover:bg-[#FAF5EF] cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          close();
                          setAuthModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#0F0C0A] hover:bg-[#FAF5EF] cursor-pointer"
                      >
                        <LogIn className="h-3.5 w-3.5 text-[#F05A28]" />
                        Sign In / Register
                      </button>
                      <button
                        type="button"
                        disabled={authBusy}
                        onClick={() => handleGuestStart(close)}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#7A726A] hover:bg-[#FAF5EF] hover:text-[#0F0C0A] cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#FFB347]" />
                        {authBusy ? 'Starting guest…' : 'Quick Guest Session'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </OriginMenu>
          </div>
        </header>

        {/* Main Route Stage */}
        <main
          className={`relative z-10 flex-1 px-4 pt-6 sm:px-8 sm:pt-8 ${
            isDashboard ? 'pb-0' : 'pb-8'
          }`}
        >
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<Dashboard searchQuery={searchQuery} />} />
              <Route
                path="/play/new"
                element={<CreateQuizModal key={location.search} />}
              />
              <Route
                path="/play/:id"
                element={<PlayQuiz onOpenAuth={() => setAuthModalOpen(true)} />}
              />
              <Route
                path="/challenge/:slug"
                element={<PlayQuiz onOpenAuth={() => setAuthModalOpen(true)} />}
              />
              <Route
                path="/history"
                element={
                  <History
                    searchQuery={searchQuery}
                    onOpenAuth={() => setAuthModalOpen(true)}
                  />
                }
              />
              <Route
                path="/leaderboard"
                element={<Leaderboard searchQuery={searchQuery} />}
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </main>

        {/* Quick-Create Spiral FAB on secondary routes */}
        {!isDashboard && (
          <ActionSpiral
            onSelect={(mode) =>
              navigate(`/play/new?mode=${encodeURIComponent(mode)}`)
            }
          />
        )}
      </div>

      {/* Minimal Studio Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
