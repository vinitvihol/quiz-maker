import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

export default function HoldToConfirm({
  children,
  onConfirm,
  durationMs = 1100,
  disabled = false,
  className = '',
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(null);

  const radius = 9;
  const circumference = 2 * Math.PI * radius;

  const stopHold = () => {
    setHolding(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgress(0);
  };

  const startHold = () => {
    if (disabled || holding) return;
    setConfirmed(false);
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        setHolding(false);
        setConfirmed(true);
        setProgress(0);
        onConfirm?.();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!confirmed) return;
    const t = setTimeout(() => setConfirmed(false), 900);
    return () => clearTimeout(t);
  }, [confirmed]);

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stopHold();
      }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      className={`relative overflow-hidden inline-flex items-center gap-2.5 rounded-full border border-[#0F0C0A] bg-[#FAF5EF] px-4 py-2 text-xs font-semibold text-[#0F0C0A] cursor-pointer select-none disabled:opacity-50 ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})`, transformOrigin: 'left center' }}
        className="pointer-events-none absolute inset-0 bg-[#FFD2B8]/70 transition-none"
      />
      <svg className="relative z-10 h-5 w-5 -rotate-90" viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="rgba(15,12,10,0.16)"
          strokeWidth="2.5"
        />
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="#F05A28"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <span className="relative z-10">
        {confirmed ? 'Confirmed!' : holding ? 'Keep holding…' : children}
      </span>
    </motion.button>
  );
}
