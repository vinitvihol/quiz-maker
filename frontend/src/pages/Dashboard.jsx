import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Flame,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { quizApi } from '../lib/api';
import { useAuth } from '../lib/useAuth';
import HistoryPanel from '../components/HistoryPanel';
import ScoreGauge from '../components/ScoreGauge';
import TopicGallery from '../components/TopicGallery';
import {
  ActionSpiral,
  MagneticButton,
  SkeletonBox,
  SkeletonHandoff,
} from '../components/motion';

const DEMO_DASHBOARD = {
  masteryScore: 84,
  totalQuizzes: 14,
  avgAccuracy: 82,
  streakDays: 6,
  weakSpotCount: 4,
  recentQuiz: {
    attemptId: 'demo-recent',
    title: 'Neural Networks & Transformers',
    topic: 'Technology',
    score: 9,
    total: 10,
    percentage: 90,
  },
  history: [],
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 320, damping: 26 },
  },
};

function DashboardSkeleton() {
  return (
    <div className="space-y-7 pb-6">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-3">
          <SkeletonBox className="h-[210px] w-full rounded-[24px]" />
          <SkeletonBox className="h-[190px] w-full rounded-[24px]" />
        </div>
        <div className="lg:col-span-6">
          <SkeletonBox className="h-[420px] w-full rounded-[26px]" />
        </div>
        <div className="space-y-5 lg:col-span-3">
          <SkeletonBox className="h-[210px] w-full rounded-[24px]" />
          <SkeletonBox className="h-[190px] w-full rounded-[24px]" />
        </div>
      </div>
      <SkeletonBox className="h-[120px] w-full rounded-[24px]" />
      <SkeletonBox className="h-[240px] w-full rounded-t-[26px]" />
    </div>
  );
}

export default function Dashboard({ searchQuery = '' }) {
  const navigate = useNavigate();
  const { user, loading: authLoading, continueAsGuest } = useAuth();
  const [dashboardState, setDashboardState] = useState({
    userId: null,
    data: null,
    error: false,
  });
  const [guestStarting, setGuestStarting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    quizApi
      .getDashboard()
      .then((res) => {
        if (!cancelled) {
          setDashboardState({ userId: user.id, data: res, error: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDashboardState({ userId: user.id, data: null, error: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const isLoading =
    authLoading || (Boolean(user) && dashboardState.userId !== user.id);

  const isDemo =
    !user || dashboardState.error || !dashboardState.data;

  const telemetry = useMemo(() => {
    if (!isDemo && dashboardState.data) {
      return dashboardState.data;
    }
    return DEMO_DASHBOARD;
  }, [isDemo, dashboardState.data]);

  const recentBars = useMemo(() => {
    const src = telemetry.history || [];
    if (src.length > 0) {
      return src
        .slice(0, 8)
        .reverse()
        .map((item) => Math.max(12, Math.min(100, item.percentage)));
    }
    return [55, 72, 64, 80, 76, 88, 82, 90];
  }, [telemetry.history]);

  const streakDots = useMemo(() => {
    const activeCount = Math.min(21, Math.max(0, telemetry.streakDays || 0));
    return Array.from({ length: 21 }, (_, idx) => idx >= 21 - activeCount);
  }, [telemetry.streakDays]);

  const handleQuickGuest = async () => {
    setGuestStarting(true);
    try {
      await continueAsGuest();
    } catch {
      // Ignore if backend is offline
    } finally {
      setGuestStarting(false);
    }
  };

  const recentQuiz = telemetry.recentQuiz;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col"
    >
      {/* Subtle Guest / Demo Banner when unauthenticated */}
      {!authLoading && !user && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F0C0A]/12 bg-[#FFFFFF]/80 px-4 py-2.5 backdrop-blur-xs">
          <div className="flex items-center gap-2 text-xs text-[#7A726A]">
            <Sparkles className="h-4 w-4 text-[#F05A28]" />
            <span>
              Viewing <strong className="text-[#0F0C0A]">sample telemetry</strong>. Start a quick guest pass to track your live mastery score &amp; weak spots.
            </span>
          </div>
          <MagneticButton
            variant="obsidian"
            className="px-4 py-1.5 text-xs"
            disabled={guestStarting}
            onClick={handleQuickGuest}
          >
            {guestStarting ? 'Connecting…' : 'Start Guest Pass'}
          </MagneticButton>
        </div>
      )}

      <SkeletonHandoff isLoading={isLoading} skeleton={<DashboardSkeleton />}>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-7"
        >
          {/* 3-Column Editorial Telemetry Bento */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-5 lg:col-span-3">
              {/* 1. Terracotta/Amber Gradient New Quiz Card */}
              <motion.div
                variants={itemVariants}
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="relative flex flex-1 flex-col justify-between overflow-visible rounded-[24px] border border-[#0F0C0A] bg-gradient-to-br from-[#F05A28] via-[#FF7B42] to-[#FFB347] p-5 text-[#FAF5EF] shadow-[0_14px_30px_rgba(240,90,40,0.2)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center rounded-full bg-[#0F0C0A]/18 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF5EF]">
                      AI Studio
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-[#0F0C0A]">
                      New Quiz
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[#0F0C0A]/80">
                      Generate from any topic, pasted notes, or PDF deck.
                    </p>
                  </div>

                  <MagneticButton
                    variant="obsidian"
                    aria-label="Open quiz studio"
                    onClick={() => navigate('/play/new?mode=topic')}
                    className="h-10 w-10 shrink-0 p-0"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </MagneticButton>
                </div>

                <div className="mt-5 flex items-center justify-between pt-2">
                  <ActionSpiral
                    inline
                    onSelect={(mode) =>
                      navigate(`/play/new?mode=${encodeURIComponent(mode)}`)
                    }
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F0C0A]/75">
                    Topic · Notes · PDF
                  </span>
                </div>
              </motion.div>

              {/* 2. White Recent Quiz Card with Vertical Mini-Bar Sparkline */}
              <motion.div
                variants={itemVariants}
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="flex flex-1 flex-col justify-between rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                      Recent Quiz
                    </span>
                    <h3 className="mt-1 truncate font-display text-base font-extrabold text-[#0F0C0A]">
                      {recentQuiz ? recentQuiz.title : 'No attempts yet'}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#7A726A] tabular-nums">
                      {recentQuiz
                        ? `${recentQuiz.topic} · ${recentQuiz.score}/${recentQuiz.total}`
                        : 'Launch a drill to populate telemetry'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FAF5EF] border border-[#0F0C0A]/10 px-2.5 py-1 font-display text-xs font-extrabold text-[#0F0C0A] tabular-nums">
                    {recentQuiz ? `${recentQuiz.percentage}%` : '—'}
                  </span>
                </div>

                {/* Vertical Mini-Bar Sparkline */}
                <div className="mt-4 flex h-14 items-end gap-1.5 pt-2" aria-hidden="true">
                  {recentBars.map((val, idx) => {
                    const isLatest = idx === recentBars.length - 1;
                    return (
                      <motion.div
                        key={`bar-${idx}`}
                        initial={{ height: '12%' }}
                        animate={{ height: `${Math.max(16, val)}%` }}
                        transition={{
                          type: 'spring',
                          stiffness: 260,
                          damping: 24,
                          delay: idx * 0.04,
                        }}
                        className={`flex-1 rounded-t-md ${
                          isLatest ? 'bg-[#F05A28]' : 'bg-[#0F0C0A]/18'
                        }`}
                      />
                    );
                  })}
                </div>
              </motion.div>
            </div>

            {/* CENTER COLUMN: Radial ScoreGauge */}
            <motion.div variants={itemVariants} className="lg:col-span-6">
              <ScoreGauge
                score={telemetry.masteryScore}
                totalQuizzes={telemetry.totalQuizzes}
                avgAccuracy={telemetry.avgAccuracy}
                streakDays={telemetry.streakDays}
                isDemo={isDemo}
              />
            </motion.div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-5 lg:col-span-3">
              {/* 1. White Weak Spot Card with Coral Gap Pill */}
              <motion.div
                variants={itemVariants}
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="flex flex-1 flex-col justify-between rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-5 shadow-2xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                      Weak Spot
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F05A28] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FAF5EF]">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      Gap
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-4xl font-extrabold text-[#0F0C0A] tabular-nums">
                      {telemetry.weakSpotCount}
                    </span>
                    <span className="text-xs font-medium text-[#7A726A]">
                      missed items queued
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#7A726A]">
                    Targeted retry deck clears items as soon as you nail them.
                  </p>
                </div>

                <div className="mt-4 pt-2">
                  <MagneticButton
                    variant="cream"
                    onClick={() => navigate('/play/weak-spots')}
                    className="w-full justify-between px-4 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw className="h-3.5 w-3.5 text-[#F05A28]" />
                      Retry Missed
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </MagneticButton>
                </div>
              </motion.div>

              {/* 2. White Best Streak Card with Dot-Matrix Sparkline */}
              <motion.div
                variants={itemVariants}
                whileHover={{ y: -3 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="flex flex-1 flex-col justify-between rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                      Best Streak
                    </span>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-extrabold text-[#0F0C0A] tabular-nums">
                        {telemetry.streakDays}
                      </span>
                      <span className="text-xs font-semibold text-[#7A726A]">
                        days active
                      </span>
                    </div>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFD2B8]/60 text-[#F05A28]">
                    <Flame className="h-4 w-4" />
                  </span>
                </div>

                {/* 21-Cell Dot-Matrix Sparkline */}
                <div className="mt-4 space-y-1.5">
                  <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
                    {streakDots.map((active, idx) => (
                      <span
                        key={`dot-${idx}`}
                        className={`h-2.5 w-full rounded-full transition-colors ${
                          active
                            ? idx === streakDots.length - 1
                              ? 'bg-[#F05A28]'
                              : 'bg-[#0F0C0A]'
                            : 'bg-[#EFEAE4]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-semibold text-[#7A726A]">
                    <span>21-day cadence</span>
                    <span className="inline-flex items-center gap-1 text-[#0F0C0A] tabular-nums">
                      <TrendingUp className="h-3 w-3 text-[#F05A28]" />
                      {telemetry.avgAccuracy}% avg
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Velocity-Tilt Infinite Topic Gallery */}
          <motion.div variants={itemVariants}>
            <TopicGallery searchQuery={searchQuery} />
          </motion.div>

          {/* Docked Bottom Obsidian History Drawer */}
          <motion.div variants={itemVariants} className="-mx-4 sm:-mx-8">
            <HistoryPanel history={telemetry.history || []} isDemo={isDemo} />
          </motion.div>
        </motion.div>
      </SkeletonHandoff>
    </motion.div>
  );
}
