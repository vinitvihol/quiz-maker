import { AnimatePresence, motion } from 'framer-motion';

export default function ButtonToProgress({
  isLoading = false,
  progress = 64,
  loadingLabel = 'Generating…',
  children,
  onClick,
  disabled = false,
  className = '',
}) {
  const clamped = Math.max(8, Math.min(100, Math.round(progress)));

  return (
    <motion.div
      layout
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className={`inline-block ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isLoading ? (
          <motion.div
            key="progress-pill"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            className="relative flex h-11 min-w-[210px] items-center justify-between overflow-hidden rounded-full border border-[#0F0C0A] bg-[#0F0C0A] px-4 text-xs font-semibold text-[#FAF5EF]"
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${clamped}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              className="absolute inset-y-0 left-0 bg-[#F05A28]"
            />
            <span className="relative z-10 truncate pr-3">{loadingLabel}</span>
            <span className="relative z-10 tabular-nums font-bold">{clamped}%</span>
          </motion.div>
        ) : (
          <motion.button
            key="cta-btn"
            type="button"
            disabled={disabled}
            onClick={onClick}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            whileTap={disabled ? undefined : { scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#0F0C0A] bg-[#0F0C0A] px-6 text-sm font-semibold text-[#FAF5EF] hover:bg-[#1E1916] cursor-pointer select-none disabled:opacity-50"
          >
            {children}
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
