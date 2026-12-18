import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

const VARIANTS = {
  obsidian: 'bg-[#0F0C0A] text-[#FAF5EF] border-[#0F0C0A] hover:bg-[#1E1916]',
  coral: 'bg-[#F05A28] text-[#FAF5EF] border-[#0F0C0A] hover:bg-[#DC4D1E]',
  cream: 'bg-[#FAF5EF] text-[#0F0C0A] border-[#0F0C0A] hover:bg-[#FFFFFF]',
  white: 'bg-[#FFFFFF] text-[#0F0C0A] border-[#0F0C0A]/15 hover:border-[#0F0C0A]',
  ghost: 'bg-transparent text-[#0F0C0A] border-transparent hover:bg-[#0F0C0A]/5',
};

export default function MagneticButton({
  children,
  variant = 'obsidian',
  strength = 0.28,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const handleMouseMove = (e) => {
    if (disabled || shouldReduceMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const offsetX = e.clientX - (rect.left + rect.width / 2);
    const offsetY = e.clientY - (rect.top + rect.height / 2);
    rawX.set(Math.max(-10, Math.min(10, offsetX * strength)));
    rawY.set(Math.max(-8, Math.min(8, offsetY * strength)));
  };

  const resetPosition = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetPosition}
      style={shouldReduceMotion ? undefined : { x, y }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold tracking-tight transition-colors cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.obsidian} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
