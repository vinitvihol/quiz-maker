import { useRef, useState } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PRESET_TOPICS } from '../lib/topics';

const CARD_WIDTH = 176;
const CARD_GAP = 12;
const SINGLE_TRACK_WIDTH = PRESET_TOPICS.length * (CARD_WIDTH + CARD_GAP);

export default function TopicGallery({ searchQuery = '' }) {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const x = useMotionValue(0);
  const rawVelocity = useVelocity(x);
  const smoothVelocity = useSpring(rawVelocity, { stiffness: 180, damping: 28 });
  const skewX = useTransform(smoothVelocity, [-1400, 0, 1400], [-6.5, 0, 6.5]);
  const rotateY = useTransform(smoothVelocity, [-1400, 0, 1400], [8, 0, -8]);

  const dragState = useRef({
    active: false,
    startClientX: 0,
    startTrackX: 0,
    movedDistance: 0,
  });

  const wrapOffset = (val) => {
    let next = val % SINGLE_TRACK_WIDTH;
    if (next > 0) next -= SINGLE_TRACK_WIDTH;
    return next;
  };

  useAnimationFrame((_time, delta) => {
    if (shouldReduceMotion || hovered || dragState.current.active) return;
    const speed = 34; // px/sec
    const step = (speed * Math.min(delta, 40)) / 1000;
    x.set(wrapOffset(x.get() - step));
  });

  const handlePointerDown = (e) => {
    dragState.current = {
      active: true,
      startClientX: e.clientX,
      startTrackX: x.get(),
      movedDistance: 0,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.active) return;
    const dx = e.clientX - dragState.current.startClientX;
    dragState.current.movedDistance = Math.max(
      dragState.current.movedDistance,
      Math.abs(dx)
    );
    x.set(wrapOffset(dragState.current.startTrackX + dx));
  };

  const handlePointerUp = () => {
    dragState.current.active = false;
  };

  const handleCardClick = (topicLabel) => {
    if (dragState.current.movedDistance > 6) return;
    navigate(`/play/new?mode=topic&topic=${encodeURIComponent(topicLabel)}`);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const doubledTopics = [...PRESET_TOPICS, ...PRESET_TOPICS];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#F05A28]" />
          <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#0F0C0A]">
            Topic Deck Carousel
          </h2>
          <span className="rounded-full bg-[#EFEAE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#7A726A] tabular-nums">
            16 presets
          </span>
        </div>
        <span className="hidden sm:inline text-xs font-medium text-[#7A726A]">
          Drag or click any card to launch
        </span>
      </div>

      <div
        className="relative overflow-hidden py-2 select-none"
        style={{ perspective: 900 }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          dragState.current.active = false;
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#FAF5EF] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#FAF5EF] to-transparent"
        />

        <motion.div
          style={{ x }}
          className="flex w-max cursor-grab active:cursor-grabbing"
        >
          {doubledTopics.map((topic, idx) => {
            const Icon = topic.icon;
            const isMatch =
              normalizedQuery.length > 0 &&
              (topic.label.toLowerCase().includes(normalizedQuery) ||
                topic.tag.toLowerCase().includes(normalizedQuery));

            return (
              <motion.button
                key={`${topic.label}-${idx}`}
                type="button"
                onClick={() => handleCardClick(topic.label)}
                style={
                  shouldReduceMotion
                    ? { width: CARD_WIDTH, marginRight: CARD_GAP }
                    : {
                        width: CARD_WIDTH,
                        marginRight: CARD_GAP,
                        skewX,
                        rotateY,
                      }
                }
                whileHover={{ y: -4, scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
                className={`group flex shrink-0 flex-col justify-between rounded-[20px] border p-3.5 text-left transition-colors cursor-pointer ${
                  isMatch
                    ? 'border-[#F05A28] bg-[#FFD2B8]/45 shadow-[0_10px_24px_rgba(240,90,40,0.16)]'
                    : 'border-[#0F0C0A]/12 bg-[#FFFFFF] hover:border-[#0F0C0A] shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#0F0C0A]/10 bg-[#FAF5EF] transition-transform group-hover:scale-105"
                    style={{ color: topic.accent }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A726A]">
                    {topic.tag}
                  </span>
                </div>

                <div className="mt-4">
                  <p className="truncate font-display text-sm font-bold text-[#0F0C0A]">
                    {topic.label}
                  </p>
                  <p className="text-[11px] font-medium text-[#7A726A] group-hover:text-[#F05A28] transition-colors">
                    Quick drill →
                  </p>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
