import { useEffect, useMemo, useState } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import DustAura from './motion/DustAura';

const TOTAL_TICKS = 60;
const START_DEG = -120;
const SWEEP_DEG = 240;
const CX = 160;
const CY = 152;

function getTier(score, totalQuizzes) {
  if (totalQuizzes === 0 && score === 0) return 'Ready to Calibrate';
  if (score >= 90) return 'Grandmaster Tier';
  if (score >= 75) return 'Precision Tier';
  if (score >= 50) return 'Building Momentum';
  return 'Calibrating';
}

export default function ScoreGauge({
  score = 0,
  totalQuizzes = 0,
  avgAccuracy = 0,
  streakDays = 0,
  isDemo = false,
  titleLabel = 'Mastery Score',
  statusLabel,
  kpis,
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const shouldReduceMotion = useReducedMotion();

  const targetMotion = useMotionValue(0);
  const springScore = useSpring(targetMotion, {
    stiffness: 68,
    damping: 16,
    mass: 0.7,
  });
  const [animatedVal, setAnimatedVal] = useState(0);

  useEffect(() => {
    targetMotion.set(clamped);
  }, [clamped, targetMotion]);

  useMotionValueEvent(springScore, 'change', (latest) => {
    const rounded = Math.max(0, Math.min(100, Math.round(latest)));
    setAnimatedVal(rounded);
  });

  const displayScore = shouldReduceMotion ? clamped : animatedVal;
  const activeTickIndex =
    displayScore <= 0
      ? -1
      : Math.min(TOTAL_TICKS - 1, Math.round((displayScore / 100) * (TOTAL_TICKS - 1)));
  const needleDeg = START_DEG + (displayScore / 100) * SWEEP_DEG;

  const ticks = useMemo(() => {
    return Array.from({ length: TOTAL_TICKS }, (_, idx) => {
      const deg = START_DEG + (idx / (TOTAL_TICKS - 1)) * SWEEP_DEG;
      const rad = (deg * Math.PI) / 180;
      const isMajor = idx % 10 === 0 || idx === TOTAL_TICKS - 1;
      const innerR = isMajor ? 108 : 114;
      const outerR = 132;
      return {
        idx,
        isMajor,
        x1: CX + innerR * Math.sin(rad),
        y1: CY - innerR * Math.cos(rad),
        x2: CX + outerR * Math.sin(rad),
        y2: CY - outerR * Math.cos(rad),
      };
    });
  }, []);

  const pointsToGain = Math.max(0, 100 - clamped);
  const tierLabel = statusLabel || getTier(clamped, totalQuizzes);
  const kpiItems =
    Array.isArray(kpis) && kpis.length === 3
      ? kpis
      : [
          { label: 'Quizzes', value: totalQuizzes },
          { label: 'Avg Accuracy', value: `${avgAccuracy}%` },
          { label: 'Streak', value: `${streakDays}d`, accent: true },
        ];

  return (
    <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-[26px] border border-[#0F0C0A]/12 bg-[#FAF5EF]/75 px-5 py-6 backdrop-blur-xs">
      {/* Centered radial sunset glow & zero-gravity dust */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(65% 60% at 50% 44%, rgba(255,158,94,0.32) 0%, rgba(255,210,184,0.36) 38%, rgba(248,200,212,0.22) 66%, rgba(250,245,239,0) 100%)',
        }}
      />
      <DustAura count={24} />

      {/* Top status strip */}
      <div className="relative z-10 flex w-full items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F0C0A]/12 bg-[#FFFFFF]/85 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F0C0A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F05A28]" />
          {isDemo ? 'Preview Telemetry' : 'Live Telemetry'}
        </span>
        <span className="rounded-full bg-[#0F0C0A] px-3 py-1 text-[11px] font-semibold text-[#FAF5EF] tabular-nums">
          {pointsToGain === 0 ? 'Peak 100' : `+${pointsToGain} pts to gain`}
        </span>
      </div>

      {/* 240-deg 60-tick radial SVG dial */}
      <div className="relative z-10 mt-1 flex w-full max-w-[320px] items-center justify-center">
        <svg
          viewBox="0 0 320 245"
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={`Mastery Score ${clamped} out of 100`}
        >
          <defs>
            <filter id="coralGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#F05A28" floodOpacity="0.65" />
            </filter>
          </defs>

          {/* Subtle inner guide arc */}
          <path
            d={`M ${CX + 98 * Math.sin((START_DEG * Math.PI) / 180)} ${
              CY - 98 * Math.cos((START_DEG * Math.PI) / 180)
            } A 98 98 0 1 1 ${CX + 98 * Math.sin(((START_DEG + SWEEP_DEG) * Math.PI) / 180)} ${
              CY - 98 * Math.cos(((START_DEG + SWEEP_DEG) * Math.PI) / 180)
            }`}
            fill="none"
            stroke="rgba(15,12,10,0.08)"
            strokeWidth="1.5"
            strokeDasharray="3 5"
          />

          {/* 60 radial tick marks */}
          {ticks.map((t) => {
            const isActiveTip = t.idx === activeTickIndex && displayScore > 0;
            const isLit = t.idx < activeTickIndex;
            const stroke = isActiveTip
              ? '#F05A28'
              : isLit
                ? '#0F0C0A'
                : 'rgba(122, 114, 106, 0.28)';
            const strokeWidth = isActiveTip ? 3.5 : t.isMajor ? 2.2 : 1.5;

            return (
              <line
                key={t.idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                filter={isActiveTip ? 'url(#coralGlow)' : undefined}
              />
            );
          })}

          {/* Sweeping spring pointer needle along inner rim */}
          <motion.g
            animate={{ rotate: needleDeg }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 75, damping: 16 }
            }
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          >
            <polygon
              points={`${CX},${CY - 106} ${CX - 4.5},${CY - 92} ${CX + 4.5},${CY - 92}`}
              fill="#F05A28"
              filter="url(#coralGlow)"
            />
            <circle cx={CX} cy={CY - 92} r="2.2" fill="#0F0C0A" />
          </motion.g>
        </svg>

        {/* Center score readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-5 text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7A726A]">
            {titleLabel}
          </span>
          <span className="mt-1 font-display text-6xl font-extrabold leading-none tracking-tight text-[#0F0C0A] tabular-nums">
            {displayScore}
          </span>
          <span className="mt-2 inline-flex items-center rounded-full border border-[#F05A28]/30 bg-[#FFD2B8]/60 px-3 py-0.5 text-[11px] font-bold text-[#0F0C0A]">
            {tierLabel}
          </span>
        </div>
      </div>

      {/* 3 Compact KPIs */}
      <div className="relative z-10 mt-2 grid w-full grid-cols-3 gap-2 border-t border-[#0F0C0A]/10 pt-4">
        {kpiItems.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl bg-[#FFFFFF]/80 px-3 py-2.5 text-center border border-[#0F0C0A]/8"
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7A726A]">
              {item.label}
            </span>
            <span
              className={`mt-0.5 block font-display text-lg font-extrabold tabular-nums ${
                item.accent ? 'text-[#F05A28]' : 'text-[#0F0C0A]'
              }`}
            >
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
