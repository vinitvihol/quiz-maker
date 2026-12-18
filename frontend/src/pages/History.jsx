import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Copy,
  History as HistoryIcon,
  LogIn,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { quizApi } from '../lib/api';
import { useAuth } from '../lib/useAuth';
import {
  MagneticButton,
  SkeletonBox,
  SkeletonHandoff,
  TapPillTabs,
} from '../components/motion';

const DIFFICULTY_TABS = [
  { value: 'all', label: 'All' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

function HistorySkeleton() {
  return (
    <div className="space-y-3">
      <SkeletonBox className="h-20 w-full rounded-[22px]" />
      <SkeletonBox className="h-20 w-full rounded-[22px]" />
      <SkeletonBox className="h-20 w-full rounded-[22px]" />
    </div>
  );
}

export default function History({ searchQuery = '', onOpenAuth }) {
  const navigate = useNavigate();
  const { user, loading: authLoading, continueAsGuest } = useAuth();
  const [difficulty, setDifficulty] = useState('all');
  const [copiedSlug, setCopiedSlug] = useState('');
  const [state, setState] = useState({
    userId: null,
    history: [],
    error: '',
  });

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    quizApi
      .getHistory()
      .then((res) => {
        if (!cancelled) {
          setState({
            userId: user.id,
            history: res.history || [],
            error: '',
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            userId: user.id,
            history: [],
            error: err?.message || 'Failed to load quiz history.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const isLoading = authLoading || (Boolean(user) && state.userId !== user.id);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (state.history || []).filter((item) => {
      if (difficulty !== 'all' && item.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.topic || '').toLowerCase().includes(q)
      );
    });
  }, [state.history, difficulty, searchQuery]);

  const avgPct = useMemo(() => {
    if (filtered.length === 0) return 0;
    const sum = filtered.reduce((acc, item) => acc + (item.percentage || 0), 0);
    return Math.round(sum / filtered.length);
  }, [filtered]);

  const handleCopy = async (slug) => {
    if (!slug) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/challenge/${slug}`);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(''), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24 }}
      className="mx-auto max-w-4xl space-y-6"
    >
      {/* Obsidian Editorial Header */}
      <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#0F0C0A] p-6 sm:p-8 text-[#FAF5EF] space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF5EF]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFB347]">
              <HistoryIcon className="h-3.5 w-3.5 text-[#F05A28]" />
              Attempt Telemetry Log
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Your Quiz History
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#FAF5EF]/65">
              Review past runs, replay shared challenge decks, or drill missed questions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-[#FAF5EF]/15 bg-[#FAF5EF]/8 px-4 py-2 text-right">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#FAF5EF]/55">
                Shown / Avg
              </span>
              <span className="font-display text-lg font-extrabold tabular-nums text-[#FAF5EF]">
                {filtered.length} · {avgPct}%
              </span>
            </div>

            <MagneticButton
              variant="coral"
              onClick={() => navigate('/play/weak-spots')}
              className="text-xs px-4 py-2.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Weak Spots
            </MagneticButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#FAF5EF]/10 pt-4">
          <TapPillTabs
            size="sm"
            theme="dark"
            layoutId="history-diff-filter"
            value={difficulty}
            onChange={setDifficulty}
            tabs={DIFFICULTY_TABS}
          />
          {searchQuery && (
            <span className="text-xs font-semibold text-[#FFB347]">
              Filtering by “{searchQuery}”
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      {!authLoading && !user ? (
        <div className="rounded-[24px] border border-[#0F0C0A]/15 bg-[#FFFFFF] p-8 text-center space-y-4">
          <h2 className="font-display text-xl font-extrabold text-[#0F0C0A]">
            Sign in to view your history
          </h2>
          <p className="text-sm text-[#7A726A]">
            Every account and guest session automatically logs server-graded attempts here.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <MagneticButton variant="obsidian" onClick={() => onOpenAuth?.()}>
              <LogIn className="h-4 w-4" />
              Sign In / Register
            </MagneticButton>
            <MagneticButton variant="cream" onClick={() => continueAsGuest()}>
              Quick Guest Pass
            </MagneticButton>
          </div>
        </div>
      ) : (
        <SkeletonHandoff isLoading={isLoading} skeleton={<HistorySkeleton />}>
          {state.error ? (
            <div className="rounded-[22px] border border-[#F05A28]/40 bg-[#FFD2B8]/50 p-6 text-sm font-semibold text-[#0F0C0A]">
              {state.error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-10 text-center space-y-3">
              <Sparkles className="mx-auto h-7 w-7 text-[#F05A28]" />
              <h2 className="font-display text-xl font-extrabold text-[#0F0C0A]">
                No matching attempts yet
              </h2>
              <p className="text-sm text-[#7A726A]">
                Complete a drill or clear your filters to populate this log.
              </p>
              <div className="pt-1">
                <MagneticButton
                  variant="obsidian"
                  onClick={() => navigate('/play/new')}
                >
                  Create a Quiz
                </MagneticButton>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((item, idx) => (
                <motion.div
                  key={item.attemptId}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.25) }}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#0F0C0A]/12 bg-[#FFFFFF] px-5 py-4 shadow-2xs hover:border-[#0F0C0A] transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-display text-base font-extrabold text-[#0F0C0A]">
                        {item.title}
                      </span>
                      <span className="rounded-full bg-[#EFEAE4] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7A726A]">
                        {item.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A726A] tabular-nums">
                      {item.topic} ·{' '}
                      {new Date(item.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span
                        className={`block font-display text-xl font-extrabold tabular-nums ${
                          item.percentage >= 80
                            ? 'text-[#0F0C0A]'
                            : item.percentage >= 50
                              ? 'text-[#FFB347]'
                              : 'text-[#F05A28]'
                        }`}
                      >
                        {item.percentage}%
                      </span>
                      <span className="block text-[11px] font-semibold text-[#7A726A] tabular-nums">
                        {item.score}/{item.total}
                      </span>
                    </div>

                    {item.shareSlug && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Copy challenge link"
                          onClick={() => handleCopy(item.shareSlug)}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0F0C0A]/15 bg-[#FAF5EF] text-[#0F0C0A] hover:border-[#0F0C0A] cursor-pointer"
                        >
                          {copiedSlug === item.shareSlug ? (
                            <Check className="h-3.5 w-3.5 text-[#F05A28]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <MagneticButton
                          variant="cream"
                          onClick={() => navigate(`/challenge/${item.shareSlug}`)}
                          className="px-3.5 py-2 text-xs"
                        >
                          Replay
                          <ArrowRight className="h-3.5 w-3.5" />
                        </MagneticButton>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </SkeletonHandoff>
      )}
    </motion.section>
  );
}
