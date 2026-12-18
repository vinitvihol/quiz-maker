import { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  LogIn,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { quizApi } from '../lib/api';
import { useAuth } from '../lib/useAuth';
import ScoreGauge from '../components/ScoreGauge';
import {
  ButtonToProgress,
  HoldToConfirm,
  LiquidHeart,
  MagneticButton,
  SkeletonBox,
  SkeletonHandoff,
} from '../components/motion';

const QUESTION_SECONDS = 30;
const LETTERS = ['A', 'B', 'C', 'D'];

function getResultTier(pct) {
  if (pct === 100) return 'Flawless Run';
  if (pct >= 80) return 'High Precision';
  if (pct >= 60) return 'Solid Effort';
  return 'Room to Sharpen';
}

function getBookmarkKey(quizId) {
  return `quiz_maker_saved_${quizId}`;
}

function readBookmark(quizId) {
  if (!quizId) return false;
  try {
    return localStorage.getItem(getBookmarkKey(quizId)) === '1';
  } catch {
    return false;
  }
}

function PlaySkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <SkeletonBox className="h-16 w-full rounded-[22px]" />
      <SkeletonBox className="h-[340px] w-full rounded-[26px]" />
    </div>
  );
}

export default function PlayQuiz({ onOpenAuth }) {
  const { id, slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const { user, loading: authLoading, continueAsGuest } = useAuth();

  const stateQuiz = location.state?.quiz;
  const isWeakSpotsRoute = !slug && id === 'weak-spots';

  const currentKey = slug
    ? `slug:${slug}`
    : isWeakSpotsRoute
      ? `weak:${user?.id || 'anon'}`
      : stateQuiz && stateQuiz.quizId === id
        ? `state:${id}`
        : `missing:${id}`;

  const needsFetch = Boolean(slug) || (isWeakSpotsRoute && Boolean(user));

  const [fetchState, setFetchState] = useState({
    key: null,
    quiz: null,
    error: '',
  });

  useEffect(() => {
    if (!needsFetch) return;
    let cancelled = false;

    const req = slug ? quizApi.getBySlug(slug) : quizApi.getWeakSpots();
    req
      .then((data) => {
        if (!cancelled) {
          setFetchState({ key: currentKey, quiz: data, error: '' });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchState({
            key: currentKey,
            quiz: null,
            error: err?.message || 'Could not load quiz.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentKey, needsFetch, slug]);

  const quiz = useMemo(() => {
    if (stateQuiz && stateQuiz.quizId === id && !slug) return stateQuiz;
    if (fetchState.key === currentKey) return fetchState.quiz;
    return null;
  }, [stateQuiz, id, slug, fetchState, currentKey]);

  const loadingQuiz =
    (isWeakSpotsRoute && authLoading) ||
    (needsFetch && fetchState.key !== currentKey);

  const loadError =
    fetchState.key === currentKey ? fetchState.error : '';

  // Active play session state
  const [sessionKey, setSessionKey] = useState(currentKey);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState(25);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);
  const [challengerName, setChallengerName] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [expandedMap, setExpandedMap] = useState({});
  const [bookmarkMap, setBookmarkMap] = useState({});

  // Reset session state cleanly when navigating between different quizzes/routes
  if (sessionKey !== currentKey) {
    setSessionKey(currentKey);
    setCurrentIndex(0);
    setAnswersMap({});
    setTimeLeft(QUESTION_SECONDS);
    setSubmitting(false);
    setSubmitError('');
    setResult(null);
    setCopiedLink(false);
    setExpandedMap({});
  }

  const liked = quiz?.quizId
    ? bookmarkMap[quiz.quizId] !== undefined
      ? bookmarkMap[quiz.quizId]
      : readBookmark(quiz.quizId)
    : false;

  const toggleBookmark = (next) => {
    if (!quiz?.quizId) return;
    setBookmarkMap((prev) => ({ ...prev, [quiz.quizId]: next }));
    try {
      if (next) localStorage.setItem(getBookmarkKey(quiz.quizId), '1');
      else localStorage.removeItem(getBookmarkKey(quiz.quizId));
    } catch {
      // Ignore storage errors
    }
  };

  const questions = quiz?.questions || [];
  const activeQuestion = questions[currentIndex] || null;
  const isLastQuestion = currentIndex >= questions.length - 1;
  const currentSelected =
    activeQuestion && answersMap[activeQuestion.id] !== undefined
      ? answersMap[activeQuestion.id]
      : null;

  const submitQuiz = useCallback(
    async (overrideMap) => {
      if (!quiz || submitting || result) return;
      const mapToUse = overrideMap || answersMap;
      const payloadAnswers = quiz.questions.map((q) => ({
        questionId: q.id,
        selectedIndex: mapToUse[q.id] !== undefined ? mapToUse[q.id] : null,
      }));

      setSubmitting(true);
      setSubmitProgress(42);
      setSubmitError('');

      try {
        const res = await quizApi.submit(quiz.quizId, {
          answers: payloadAnswers,
          displayName:
            !user && challengerName.trim() ? challengerName.trim() : undefined,
        });
        setSubmitProgress(100);
        setResult(res);

        // Expand any missed questions automatically for quick review
        const autoExpand = {};
        for (const r of res.results || []) {
          if (!r.isCorrect) autoExpand[r.questionId] = true;
        }
        setExpandedMap(autoExpand);

        if (res.percentage >= 80 && !shouldReduceMotion) {
          confetti({
            particleCount: 110,
            spread: 75,
            origin: { y: 0.58 },
            colors: ['#F05A28', '#FFB347', '#0F0C0A', '#FFD2B8', '#F8C8D4'],
          });
        }
      } catch (err) {
        setSubmitError(err?.message || 'Failed to submit answers.');
      } finally {
        setSubmitting(false);
      }
    },
    [quiz, submitting, result, answersMap, user, challengerName, shouldReduceMotion]
  );

  const advanceQuestion = useCallback(
    (timedOut = false) => {
      if (!activeQuestion || submitting || result) return;
      const nextMap = { ...answersMap };
      if (timedOut && nextMap[activeQuestion.id] === undefined) {
        nextMap[activeQuestion.id] = null;
        setAnswersMap(nextMap);
      }

      if (isLastQuestion) {
        submitQuiz(nextMap);
      } else {
        setCurrentIndex((i) => i + 1);
        setTimeLeft(QUESTION_SECONDS);
      }
    },
    [activeQuestion, submitting, result, answersMap, isLastQuestion, submitQuiz]
  );

  // 30s per-question countdown timer
  useEffect(() => {
    if (!activeQuestion || result || submitting || loadingQuiz) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          advanceQuestion(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeQuestion, result, submitting, loadingQuiz, advanceQuestion]);

  // Keyboard shortcuts (1-4 to pick option, Enter to continue)
  useEffect(() => {
    if (!activeQuestion || result || submitting) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && idx < activeQuestion.options.length) {
        setAnswersMap((prev) => ({ ...prev, [activeQuestion.id]: idx }));
      } else if (e.key === 'Enter' && currentSelected !== null) {
        advanceQuestion(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeQuestion, result, submitting, currentSelected, advanceQuestion]);

  const handleCopyChallenge = async () => {
    if (!quiz?.shareSlug) return;
    const url = `${window.location.origin}/challenge/${quiz.shareSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  // Auth gate for Weak Spots route
  if (isWeakSpotsRoute && !authLoading && !user) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className="mx-auto max-w-xl py-8"
      >
        <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#FFFFFF] p-8 text-center space-y-4 shadow-xs">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD2B8]/70 text-[#F05A28]">
            <RotateCcw className="h-5 w-5" />
          </span>
          <h1 className="font-display text-2xl font-extrabold text-[#0F0C0A]">
            Sign in to unlock Weak Spots
          </h1>
          <p className="text-sm text-[#7A726A]">
            Weak Spots pulls your most recently missed questions from your account or guest pass.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <MagneticButton variant="obsidian" onClick={() => onOpenAuth?.()}>
              <LogIn className="h-4 w-4" />
              Sign In / Register
            </MagneticButton>
            <MagneticButton variant="cream" onClick={() => continueAsGuest()}>
              Quick Guest Pass
            </MagneticButton>
          </div>
        </div>
      </motion.section>
    );
  }

  // RESULTS VIEW
  if (result && quiz) {
    const missedCount = Math.max(0, result.total - result.score);
    const resultMap = new Map(
      (result.results || []).map((r) => [r.questionId, r])
    );

    return (
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.24 }}
        className="mx-auto max-w-3xl space-y-6"
      >
        <ScoreGauge
          score={result.percentage}
          titleLabel={quiz.title || 'Quiz Result'}
          statusLabel={getResultTier(result.percentage)}
          kpis={[
            { label: 'Score', value: `${result.score}/${result.total}` },
            { label: 'Accuracy', value: `${result.percentage}%` },
            {
              label: 'Missed',
              value: missedCount,
              accent: missedCount > 0,
            },
          ]}
        />

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-4 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {quiz.shareSlug && (
              <MagneticButton
                variant="coral"
                onClick={handleCopyChallenge}
                className="text-xs px-4 py-2"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Challenge Link Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Challenge Link
                  </>
                )}
              </MagneticButton>
            )}

            {missedCount > 0 && (
              <MagneticButton
                variant="obsidian"
                onClick={() => navigate('/play/weak-spots')}
                className="text-xs px-4 py-2"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#FFB347]" />
                Retry Missed ({missedCount})
              </MagneticButton>
            )}

            <MagneticButton
              variant="cream"
              onClick={() => navigate('/play/new')}
              className="text-xs px-4 py-2"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F05A28]" />
              New Quiz
            </MagneticButton>
          </div>

          <div className="flex items-center gap-2">
            {quiz.shareSlug && (
              <MagneticButton
                variant="white"
                onClick={() =>
                  navigate(`/leaderboard?quizId=${encodeURIComponent(quiz.quizId)}`)
                }
                className="text-xs px-3.5 py-2"
              >
                <Trophy className="h-3.5 w-3.5 text-[#FFB347]" />
                Rankings
              </MagneticButton>
            )}
            <LiquidHeart
              liked={liked}
              onToggle={toggleBookmark}
              label="Bookmark quiz"
            />
          </div>
        </div>

        {/* Expandable Question Review */}
        <div className="rounded-[24px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-5 sm:p-6 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#0F0C0A]">
              Question Breakdown
            </h2>
            <button
              type="button"
              onClick={() => {
                const anyClosed = questions.some((q) => !expandedMap[q.id]);
                const next = {};
                questions.forEach((q) => {
                  next[q.id] = anyClosed;
                });
                setExpandedMap(next);
              }}
              className="text-xs font-semibold text-[#F05A28] hover:underline cursor-pointer"
            >
              {questions.some((q) => !expandedMap[q.id])
                ? 'Expand all'
                : 'Collapse all'}
            </button>
          </div>

          <div className="space-y-2.5">
            {questions.map((q, idx) => {
              const r = resultMap.get(q.id);
              const isOpen = Boolean(expandedMap[q.id]);
              const isCorrect = Boolean(r?.isCorrect);
              const userChoice =
                r?.selectedIndex !== null && r?.selectedIndex !== undefined
                  ? q.options[r.selectedIndex]
                  : 'Timed out / No answer';
              const correctText =
                r?.correctIndex !== undefined
                  ? q.options[r.correctIndex]
                  : '';

              return (
                <div
                  key={q.id}
                  className="overflow-hidden rounded-2xl border border-[#0F0C0A]/10 bg-[#FAF5EF]/60"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedMap((prev) => ({
                        ...prev,
                        [q.id]: !prev[q.id],
                      }))
                    }
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer hover:bg-[#FAF5EF]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F0C0A]" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-[#F05A28]" />
                      )}
                      <span className="text-xs font-bold text-[#7A726A] tabular-nums">
                        Q{idx + 1}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#0F0C0A]">
                        {q.question}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          isCorrect
                            ? 'bg-[#0F0C0A] text-[#FAF5EF]'
                            : 'bg-[#F05A28]/15 text-[#F05A28]'
                        }`}
                      >
                        {isCorrect ? 'Correct' : 'Missed'}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#7A726A] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-[#0F0C0A]/8 bg-[#FFFFFF] px-4 py-3.5 text-xs space-y-2"
                      >
                        <p className="font-semibold text-[#0F0C0A]">
                          {q.question}
                        </p>
                        <div className="flex flex-wrap gap-4">
                          <span
                            className={
                              isCorrect
                                ? 'font-semibold text-[#0F0C0A]'
                                : 'font-semibold text-[#F05A28]'
                            }
                          >
                            Your pick: {userChoice}
                          </span>
                          {!isCorrect && (
                            <span className="font-semibold text-[#0F0C0A]">
                              Correct: {correctText}
                            </span>
                          )}
                        </div>
                        {r?.explanation && (
                          <p className="rounded-xl bg-[#FAF5EF] p-3 leading-relaxed text-[#7A726A]">
                            {r.explanation}
                          </p>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </motion.section>
    );
  }

  // ACTIVE QUIZ / LOADING / EMPTY STATE
  const ringRadius = 18;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - timeLeft / QUESTION_SECONDS);
  const timerColor =
    timeLeft > 15 ? '#0F0C0A' : timeLeft > 7 ? '#FFB347' : '#F05A28';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24 }}
      className="mx-auto max-w-3xl"
    >
      <SkeletonHandoff isLoading={loadingQuiz} skeleton={<PlaySkeleton />}>
        {loadError || !quiz ? (
          <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#FFFFFF] p-8 text-center space-y-4">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD2B8]/70 text-[#F05A28]">
              <AlertCircle className="h-5 w-5" />
            </span>
            <h2 className="font-display text-2xl font-extrabold text-[#0F0C0A]">
              {loadError || 'Quiz session unavailable'}
            </h2>
            <p className="text-sm text-[#7A726A]">
              Create a fresh deck or open a shared Beat My Score challenge URL.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <MagneticButton
                variant="obsidian"
                onClick={() => navigate('/play/new')}
              >
                Create New Quiz
              </MagneticButton>
              <MagneticButton variant="cream" onClick={() => navigate('/')}>
                Overview
              </MagneticButton>
            </div>
          </div>
        ) : questions.length === 0 ? (
          <div className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#FFFFFF] p-8 text-center space-y-4">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD2B8]/70 text-[#F05A28]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <h2 className="font-display text-2xl font-extrabold text-[#0F0C0A]">
              Zero Weak Spots!
            </h2>
            <p className="text-sm text-[#7A726A]">
              You have no missed questions waiting for retry right now.
            </p>
            <MagneticButton
              variant="obsidian"
              onClick={() => navigate('/play/new')}
            >
              Launch Fresh Drill
            </MagneticButton>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Challenge banner for public slug visitors without auth */}
            {slug && !user && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F0C0A]/15 bg-[#FFFFFF] px-4 py-3">
                <span className="text-xs font-semibold text-[#7A726A]">
                  Competing on challenge{' '}
                  <strong className="text-[#0F0C0A] tabular-nums">{slug}</strong>
                </span>
                <input
                  type="text"
                  value={challengerName}
                  maxLength={60}
                  onChange={(e) => setChallengerName(e.target.value)}
                  placeholder="Your leaderboard name (optional)"
                  className="w-full sm:w-64 rounded-full border border-[#0F0C0A]/15 bg-[#FAF5EF] px-3.5 py-1.5 text-xs font-medium text-[#0F0C0A] placeholder:text-[#7A726A] focus:border-[#0F0C0A] focus:outline-none"
                />
              </div>
            )}

            {/* Top Stage Bar */}
            <div className="rounded-[22px] border border-[#0F0C0A]/12 bg-[#FFFFFF] p-4 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="rounded-full bg-[#0F0C0A] px-3 py-1 text-xs font-bold text-[#FAF5EF] tabular-nums">
                    Q{currentIndex + 1} / {questions.length}
                  </span>
                  <span className="truncate font-display text-sm font-extrabold text-[#0F0C0A]">
                    {quiz.title}
                  </span>
                  <span className="rounded-full bg-[#EFEAE4] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                    {quiz.difficulty}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* 30s Radial Countdown Ring */}
                  <div
                    className="relative flex h-11 w-11 items-center justify-center"
                    aria-label={`${timeLeft} seconds remaining`}
                  >
                    <svg
                      className="h-11 w-11 -rotate-90"
                      viewBox="0 0 44 44"
                    >
                      <circle
                        cx="22"
                        cy="22"
                        r={ringRadius}
                        fill="none"
                        stroke="rgba(15,12,10,0.1)"
                        strokeWidth="3"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r={ringRadius}
                        fill="none"
                        stroke={timerColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOffset}
                        style={{ transition: 'stroke-dashoffset 0.35s linear, stroke 0.25s ease' }}
                      />
                    </svg>
                    <span
                      className="absolute font-display text-xs font-extrabold tabular-nums"
                      style={{ color: timerColor }}
                    >
                      {timeLeft}
                    </span>
                  </div>

                  <HoldToConfirm
                    durationMs={950}
                    onConfirm={() => navigate('/')}
                  >
                    Quit
                  </HoldToConfirm>
                </div>
              </div>

              {/* Linear Progress Bar */}
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFEAE4]">
                <motion.div
                  className="h-full rounded-full bg-[#F05A28]"
                  initial={false}
                  animate={{
                    width: `${((currentIndex + 1) / questions.length) * 100}%`,
                  }}
                  transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                />
              </div>
            </div>

            {/* Active Question Card */}
            <AnimatePresence mode="wait">
              {activeQuestion && (
                <motion.div
                  key={activeQuestion.id}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -18 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-[26px] border-2 border-[#0F0C0A] bg-[#FFFFFF] p-6 sm:p-8 shadow-[0_18px_40px_rgba(15,12,10,0.06)] space-y-6"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7A726A]">
                      <span>{activeQuestion.topic || quiz.topic}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3 text-[#F05A28]" />
                        Keys 1–4 · Enter
                      </span>
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold leading-snug text-[#0F0C0A]">
                      {activeQuestion.question}
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    {activeQuestion.options.map((opt, idx) => {
                      const picked = currentSelected === idx;
                      return (
                        <motion.button
                          key={`${activeQuestion.id}-opt-${idx}`}
                          type="button"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: idx * 0.04,
                            type: 'spring',
                            stiffness: 360,
                            damping: 26,
                          }}
                          whileTap={{ scale: 0.985 }}
                          onClick={() =>
                            setAnswersMap((prev) => ({
                              ...prev,
                              [activeQuestion.id]: idx,
                            }))
                          }
                          className={`flex w-full items-center gap-3.5 rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                            picked
                              ? 'border-[#0F0C0A] bg-[#FFD2B8]/55 shadow-xs'
                              : 'border-[#0F0C0A]/12 bg-[#FAF5EF]/65 hover:border-[#0F0C0A] hover:bg-[#FAF5EF]'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold tabular-nums ${
                              picked
                                ? 'border-[#0F0C0A] bg-[#0F0C0A] text-[#FAF5EF]'
                                : 'border-[#0F0C0A]/20 bg-[#FFFFFF] text-[#0F0C0A]'
                            }`}
                          >
                            {LETTERS[idx] || idx + 1}
                          </span>
                          <span className="text-sm font-semibold text-[#0F0C0A]">
                            {opt}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>

                  {submitError && (
                    <div className="rounded-xl border border-[#F05A28]/40 bg-[#FFD2B8]/55 px-3.5 py-2.5 text-xs font-semibold text-[#0F0C0A]">
                      {submitError}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-[#7A726A]">
                      {currentSelected === null
                        ? 'Select an option to continue'
                        : 'Locked in — ready when you are'}
                    </span>

                    {isLastQuestion ? (
                      <ButtonToProgress
                        isLoading={submitting}
                        progress={submitProgress}
                        loadingLabel="Grading on server…"
                        disabled={currentSelected === null}
                        onClick={() => submitQuiz()}
                      >
                        Submit &amp; Grade
                        <Check className="h-4 w-4 text-[#FFB347]" />
                      </ButtonToProgress>
                    ) : (
                      <MagneticButton
                        variant="obsidian"
                        disabled={currentSelected === null}
                        onClick={() => advanceQuestion(false)}
                      >
                        Next Question
                        <ArrowRight className="h-4 w-4" />
                      </MagneticButton>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </SkeletonHandoff>
    </motion.section>
  );
}
