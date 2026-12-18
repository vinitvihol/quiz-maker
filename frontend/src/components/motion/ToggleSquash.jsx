import { useId } from 'react';
import { motion } from 'framer-motion';

export default function ToggleSquash({
  options,
  value,
  onChange,
  checked,
  onCheckedChange,
  label,
  className = '',
}) {
  const autoId = useId();

  if (Array.isArray(options) && options.length > 0) {
    return (
      <div
        role="group"
        aria-label={label || 'Toggle options'}
        className={`inline-flex items-center rounded-full border border-[#0F0C0A]/15 bg-[#EFEAE4]/80 p-1 ${className}`}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <motion.button
              key={opt.value}
              type="button"
              onClick={() => onChange?.(opt.value)}
              whileTap={{ scaleX: 1.08, scaleY: 0.92 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              className={`relative z-10 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer select-none transition-colors ${
                active ? 'text-[#FAF5EF]' : 'text-[#7A726A] hover:text-[#0F0C0A]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`squash-seg-${autoId}`}
                  transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                  className="absolute inset-0 -z-10 rounded-full bg-[#0F0C0A]"
                />
              )}
              {opt.label}
            </motion.button>
          );
        })}
      </div>
    );
  }

  const isOn = Boolean(checked);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label || 'Toggle'}
      onClick={() => onCheckedChange?.(!isOn)}
      className={`inline-flex items-center gap-2.5 cursor-pointer select-none ${className}`}
    >
      <motion.span
        animate={{ backgroundColor: isOn ? '#F05A28' : '#EFEAE4' }}
        transition={{ duration: 0.2 }}
        className="relative flex h-7 w-12 items-center rounded-full border border-[#0F0C0A] p-0.5"
      >
        <motion.span
          layout
          whileTap={{ scaleX: 1.25, scaleY: 0.82 }}
          animate={{ x: isOn ? 20 : 0 }}
          transition={{ type: 'spring', stiffness: 520, damping: 26 }}
          className="h-5 w-5 rounded-full bg-[#0F0C0A] shadow-sm"
        />
      </motion.span>
      {label && <span className="text-xs font-semibold text-[#0F0C0A]">{label}</span>}
    </button>
  );
}
