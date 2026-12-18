import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, FileUp, Plus, Sparkles } from 'lucide-react';

const FLOATING_ACTIONS = [
  { id: 'topic', label: 'Topic', icon: Sparkles, x: -16, y: -156 },
  { id: 'text', label: 'Notes', icon: FileText, x: -104, y: -112 },
  { id: 'pdf', label: 'PDF', icon: FileUp, x: -146, y: -24 },
];

const INLINE_ACTIONS = [
  { id: 'topic', label: 'Topic', icon: Sparkles, x: 4, y: -124 },
  { id: 'text', label: 'Notes', icon: FileText, x: 82, y: -86 },
  { id: 'pdf', label: 'PDF', icon: FileUp, x: 112, y: -16 },
];

export default function ActionSpiral({
  onSelect,
  actions,
  inline = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const items = actions || (inline ? INLINE_ACTIONS : FLOATING_ACTIONS);

  return (
    <div
      className={
        inline
          ? `relative inline-flex items-center ${className}`
          : `fixed bottom-7 right-7 z-40 ${className}`
      }
    >
      <AnimatePresence>
        {open && (
          <>
            {!inline && (
              <motion.div
                key="spiral-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
                className="fixed inset-0 -z-10 bg-[#0F0C0A]/10 backdrop-blur-[1px]"
              />
            )}
            {items.map((action, index) => {
              const Icon = action.icon;
              return (
                <motion.button
                  key={action.id}
                  type="button"
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: -45 }}
                  animate={{
                    opacity: 1,
                    x: action.x,
                    y: action.y,
                    scale: 1,
                    rotate: 0,
                  }}
                  exit={{ opacity: 0, x: 0, y: 0, scale: 0.4, rotate: 25 }}
                  transition={{
                    type: 'spring',
                    stiffness: 420,
                    damping: 24,
                    delay: index * 0.04,
                  }}
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setOpen(false);
                    onSelect?.(action.id);
                  }}
                  className={`absolute z-30 flex items-center gap-2 rounded-full border-2 border-[#0F0C0A] bg-[#FFFFFF] px-3 py-1.5 text-xs font-bold text-[#0F0C0A] shadow-[0_10px_24px_rgba(15,12,10,0.16)] hover:bg-[#FAF5EF] cursor-pointer whitespace-nowrap ${
                    inline ? 'bottom-0 left-0' : 'bottom-0 right-0'
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FFD2B8] text-[#F05A28]">
                    <Icon className="h-3 w-3" />
                  </span>
                  <span>{action.label}</span>
                </motion.button>
              );
            })}
          </>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label={open ? 'Close quick create menu' : 'Quick create quiz'}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        animate={{ rotate: open ? 45 : 0 }}
        transition={{ type: 'spring', stiffness: 460, damping: 26 }}
        className={
          inline
            ? 'relative z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#0F0C0A] bg-[#FAF5EF] text-[#0F0C0A] shadow-xs cursor-pointer'
            : 'flex h-13 w-13 items-center justify-center rounded-full border-2 border-[#0F0C0A] bg-[#F05A28] text-[#FAF5EF] shadow-[0_12px_28px_rgba(240,90,40,0.34)] cursor-pointer'
        }
      >
        <Plus className={inline ? 'h-4 w-4' : 'h-6 w-6'} />
      </motion.button>
    </div>
  );
}
