import { useId } from 'react';
import { motion } from 'framer-motion';

export default function TapPillTabs({
  tabs = [],
  value,
  onChange,
  layoutId,
  size = 'md',
  theme = 'light',
  className = '',
}) {
  const autoId = useId();
  const pillId = layoutId || `tap-pill-${autoId}`;

  const paddingClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';

  const isDark = theme === 'dark';

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-full border p-1 backdrop-blur-sm ${
        isDark
          ? 'border-[#FAF5EF]/15 bg-[#FAF5EF]/8'
          : 'border-[#0F0C0A]/12 bg-[#FFFFFF]/80'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        const Icon = tab.icon;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange?.(tab.value)}
            className={`relative z-10 inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors cursor-pointer select-none ${paddingClass} ${
              isDark
                ? isActive
                  ? 'text-[#0F0C0A]'
                  : 'text-[#FAF5EF]/65 hover:text-[#FAF5EF]'
                : isActive
                  ? 'text-[#FAF5EF]'
                  : 'text-[#7A726A] hover:text-[#0F0C0A]'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={pillId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={`absolute inset-0 -z-10 rounded-full shadow-sm ${
                  isDark ? 'bg-[#FAF5EF]' : 'bg-[#0F0C0A]'
                }`}
              />
            )}
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
