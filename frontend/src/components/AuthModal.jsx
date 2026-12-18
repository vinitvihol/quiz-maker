import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, UserCheck, X } from 'lucide-react';
import { useAuth } from '../lib/useAuth';
import { MagneticButton, TapPillTabs } from './motion';

const AUTH_TABS = [
  { value: 'login', label: 'Sign In' },
  { value: 'register', label: 'Create Account' },
];

export default function AuthModal({ open, onClose }) {
  const { login, register, continueAsGuest } = useAuth();
  const [mode, setMode] = useState('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    if (mode === 'register' && !displayName.trim()) {
      setError('Display name is required.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        await register({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        });
      } else {
        await login({
          email: email.trim(),
          password,
        });
      }
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Authentication failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleGuest = async () => {
    setError('');
    setBusy(true);
    try {
      await continueAsGuest();
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Could not start guest session.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onClose?.()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0C0A]/45 p-4 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md overflow-hidden rounded-[26px] border-2 border-[#0F0C0A] bg-[#FAF5EF] p-6 sm:p-7 shadow-[0_24px_60px_rgba(15,12,10,0.28)]"
          >
            <button
              type="button"
              aria-label="Close authentication modal"
              onClick={() => onClose?.()}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#0F0C0A]/15 bg-[#FFFFFF] text-[#0F0C0A] hover:border-[#0F0C0A] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-1 pr-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD2B8]/60 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0F0C0A]">
                <UserCheck className="h-3 w-3 text-[#F05A28]" />
                Studio Access
              </span>
              <h2
                id="auth-modal-title"
                className="font-display text-2xl font-extrabold tracking-tight text-[#0F0C0A]"
              >
                {mode === 'login' ? 'Welcome back' : 'Create your studio pass'}
              </h2>
              <p className="text-xs text-[#7A726A]">
                Save attempts, track mastery streaks, and unlock Weak Spots retry.
              </p>
            </div>

            <div className="mt-4">
              <TapPillTabs
                size="sm"
                layoutId="auth-mode-tabs"
                value={mode}
                onChange={(val) => {
                  setMode(val);
                  setError('');
                }}
                tabs={AUTH_TABS}
              />
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    maxLength={60}
                    className="w-full rounded-xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#0F0C0A] placeholder:text-[#7A726A]/60 focus:border-[#0F0C0A] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#0F0C0A] placeholder:text-[#7A726A]/60 focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-medium text-[#0F0C0A] placeholder:text-[#7A726A]/60 focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-[#F05A28]/40 bg-[#FFD2B8]/55 px-3 py-2 text-xs font-semibold text-[#0F0C0A]">
                  {error}
                </div>
              )}

              <div className="pt-1 flex flex-col gap-2.5">
                <MagneticButton
                  type="submit"
                  variant="obsidian"
                  disabled={busy}
                  className="w-full py-2.5"
                >
                  {busy
                    ? 'Authenticating…'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </MagneticButton>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGuest}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#0F0C0A]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#0F0C0A] hover:border-[#0F0C0A] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#F05A28]" />
                  Continue as Guest
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
