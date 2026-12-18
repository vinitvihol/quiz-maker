import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Crown, Medal, Trophy, X } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { quizApi } from '../lib/api';
import {
  MagneticButton,
  SkeletonBox,
  SkeletonHandoff,
} from '../components/motion';

function LeaderboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonBox className="h-36 rounded-[24px]" />
        <SkeletonBox className="h-36 rounded-[24px]" />
        <SkeletonBox className="h-36 rounded-[24px]" />
      </div>
      <SkeletonBox className="h-44 w-full rounded-[24px]" />
    </div>
  );
}

export default function Leaderboard({ searchQuery = '' }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const quizIdFilter = searchParams.get('quizId') || '';

  const [state, setState] = useState({
    key: null,
    rows: [],
    error: '',
  });

  const currentKey = quizIdFilter || 'global';

  useEffect(() => {
    let cancelled = false;
    quizApi
      .getLeaderboard(quizIdFilter || undefined)
      .then((res) => {
        if (!cancelled) {
          setState({
            key: currentKey,
            rows: res.leaderboard || [],
            error: '',
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            key: currentKey,
            rows: [],
            error: err?.message || 'Failed to load leaderboard.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [quizIdFilter, currentKey]);

  const isLoading = state.key !== currentKey;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.rows;
    return state.rows.filter(
      (r) =>
        (r.displayName || '').toLowerCase().includes(q) ||
        (r.quizTitle || '').toLowerCase().includes(q) ||
        (r.topic || '').toLowerCase().includes(q)
    );
  }, [state.rows, searchQuery]);

  const podium = filteredRows.slice(0, 3);
  const rest = filteredRows.slice(3);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24 }}
      className="mx-auto max-w-4xl space-y-6"
    >
      {/* Obsidian Header */}
      <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#0F0C0A] p-6 sm:p-8 text-[#FAF5EF]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF5EF]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFB347]">
              <Trophy className="h-3.5 w-3.5 text-[#F05A28]" />
              Verified Server Rankings
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              {quizIdFilter ? 'Quiz Challenge Standings' : 'Global Top 10'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#FAF5EF]/65">
              Ranked strictly by server-graded accuracy, raw score, and earliest completion.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {quizIdFilter && (
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FAF5EF]/25 bg-[#FAF5EF]/10 px-3.5 py-2 text-xs font-semibold text-[#FAF5EF] hover:bg-[#FAF5EF]/20 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                View Global Top 10
              </button>
            )}
            <MagneticButton
              variant="coral"
              onClick={() => navigate('/play/new')}
              className="text-xs px-4 py-2.5"
            >
              Take a Drill
            </MagneticButton>
          </div>
        </div>
      </div>

      <SkeletonHandoff isLoading={isLoading} skeleton={<LeaderboardSkeleton />}>
        {state.error ? (
          <div className="rounded-[22px] border border-[#F05A28]/40 bg-[#FFD2B8]/50 p-6 text-sm font-semibold text-[#0F0C0A]">
            {state.error}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-10 text-center space-y-3">
            <Trophy className="mx-auto h-7 w-7 text-[#F05A28]" />
            <h2 className="font-display text-xl font-extrabold text-[#0F0C0A]">
              No leaderboard entries yet
            </h2>
            <p className="text-sm text-[#7A726A]">
              Complete a quiz or adjust your search query to claim #1.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Top 3 Podium Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {podium.map((entry, idx) => {
                const isFirst = idx === 0;
                return (
                  <motion.div
                    key={entry.attemptId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={`flex flex-col justify-between rounded-[24px] border p-5 ${
                      isFirst
                        ? 'border-[#0F0C0A] bg-gradient-to-br from-[#FFD2B8]/65 via-[#FFFFFF] to-[#FFFFFF] shadow-[0_12px_28px_rgba(240,90,40,0.12)]'
                        : 'border-[#0F0C0A]/15 bg-[#FFFFFF]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                            isFirst
                              ? 'bg-[#F05A28] text-[#FAF5EF]'
                              : 'bg-[#0F0C0A] text-[#FAF5EF]'
                          }`}
                        >
                          {isFirst ? (
                            <Crown className="h-3 w-3" />
                          ) : (
                            <Medal className="h-3 w-3 text-[#FFB347]" />
                          )}
                          #{idx + 1}
                        </span>
                        <span className="font-display text-2xl font-extrabold text-[#0F0C0A] tabular-nums">
                          {entry.percentage}%
                        </span>
                      </div>

                      <h3 className="mt-3 truncate font-display text-base font-extrabold text-[#0F0C0A]">
                        {entry.displayName}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-[#7A726A]">
                        {entry.quizTitle}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#0F0C0A]/8 pt-3 text-xs">
                      <span className="font-bold text-[#0F0C0A] tabular-nums">
                        {entry.score}/{entry.total} pts
                      </span>
                      {entry.shareSlug && (
                        <button
                          type="button"
                          onClick={() => navigate(`/challenge/${entry.shareSlug}`)}
                          className="inline-flex items-center gap-1 font-bold text-[#F05A28] hover:underline cursor-pointer"
                        >
                          Beat Score
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Ranks 4+ */}
            {rest.length > 0 && (
              <div className="overflow-hidden rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] divide-y divide-[#0F0C0A]/8">
                {rest.map((entry, idx) => (
                  <div
                    key={entry.attemptId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FAF5EF]/60 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFEAE4] font-display text-xs font-extrabold text-[#0F0C0A] tabular-nums">
                        #{idx + 4}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-extrabold text-[#0F0C0A]">
                          {entry.displayName}
                        </p>
                        <p className="truncate text-xs text-[#7A726A]">
                          {entry.quizTitle} · {entry.topic}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="block font-display text-base font-extrabold text-[#0F0C0A] tabular-nums">
                          {entry.percentage}%
                        </span>
                        <span className="block text-[11px] font-medium text-[#7A726A] tabular-nums">
                          {entry.score}/{entry.total}
                        </span>
                      </div>

                      {entry.shareSlug && (
                        <MagneticButton
                          variant="cream"
                          onClick={() => navigate(`/challenge/${entry.shareSlug}`)}
                          className="px-3 py-1.5 text-xs"
                        >
                          Challenge
                          <ArrowRight className="h-3 w-3" />
                        </MagneticButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </SkeletonHandoff>
    </motion.section>
  );
}
