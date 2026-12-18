import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';

export default function SearchExpand({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search topics or quizzes…',
  className = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const [internalQuery, setInternalQuery] = useState('');
  const inputRef = useRef(null);

  const query = value !== undefined ? value : internalQuery;
  const setQuery = (next) => {
    if (value === undefined) setInternalQuery(next);
    onChange?.(next);
  };

  useEffect(() => {
    if (expanded) {
      const id = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(id);
    }
  }, [expanded]);

  const handleClose = () => {
    setQuery('');
    setExpanded(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(query);
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      animate={{ width: expanded ? 236 : 40 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={`relative flex h-10 items-center overflow-hidden rounded-full border border-[#0F0C0A]/15 bg-[#FFFFFF] shadow-xs ${className}`}
    >
      <button
        type="button"
        aria-label={expanded ? 'Submit search' : 'Open search'}
        onClick={() => {
          if (!expanded) {
            setExpanded(true);
          } else {
            onSubmit?.(query);
          }
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center text-[#0F0C0A] hover:text-[#F05A28] transition-colors cursor-pointer"
      >
        <Search className="h-4 w-4" />
      </button>

      {expanded && (
        <>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') handleClose();
            }}
            placeholder={placeholder}
            className="h-full w-full bg-transparent pr-8 text-xs font-medium text-[#0F0C0A] placeholder:text-[#7A726A] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close search"
            onClick={handleClose}
            className="absolute right-2 flex h-6 w-6 items-center justify-center rounded-full text-[#7A726A] hover:bg-[#EFEAE4] hover:text-[#0F0C0A] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </motion.form>
  );
}
