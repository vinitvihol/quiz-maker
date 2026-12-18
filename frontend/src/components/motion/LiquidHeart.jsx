import { useId } from 'react';
import { motion } from 'framer-motion';

export default function LiquidHeart({
  liked = false,
  onToggle,
  size = 22,
  label = 'Toggle favorite',
  className = '',
}) {
  const clipId = useId();
  const heartPath =
    'M12 20.4s-7.4-4.7-9.6-9C.6 7.9 2.5 4 6.2 4c2 0 3.7 1 4.8 2.5C12.1 5 13.8 4 15.8 4c3.7 0 5.6 3.9 3.8 7.4-2.2 4.3-7.6 9-7.6 9z';

  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={liked}
      onClick={() => onToggle?.(!liked)}
      whileTap={{ scale: 0.85 }}
      animate={liked ? { scale: [1, 1.24, 0.94, 1] } : { scale: 1 }}
      transition={{ type: 'spring', stiffness: 480, damping: 20 }}
      className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0F0C0A]/12 bg-[#FFFFFF] hover:border-[#F05A28]/50 cursor-pointer select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="overflow-visible"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={heartPath} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <motion.rect
            x="0"
            width="24"
            height="24"
            initial={false}
            animate={{ y: liked ? 0 : 24 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            fill="#F05A28"
          />
        </g>

        <path
          d={heartPath}
          fill="none"
          stroke={liked ? '#F05A28' : '#7A726A'}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </motion.button>
  );
}
