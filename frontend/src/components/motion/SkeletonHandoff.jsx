import { AnimatePresence, motion } from 'framer-motion';

export function SkeletonBox({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`cream-shimmer rounded-2xl border border-[#0F0C0A]/8 ${className}`}
    />
  );
}

export default function SkeletonHandoff({
  isLoading,
  skeleton,
  children,
  className = '',
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {isLoading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0.6 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          className={className}
        >
          {skeleton || (
            <div className="space-y-3">
              <SkeletonBox className="h-6 w-2/5" />
              <SkeletonBox className="h-24 w-full" />
            </div>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0, y: 6, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
