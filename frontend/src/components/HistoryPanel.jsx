import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TapPillTabs } from './motion';

const DEMO_SERIES = [
  { attemptId: 'demo-1', title: 'Space Exploration', topic: 'Space', score: 3, total: 5, percentage: 60, daysAgo: 22 },
  { attemptId: 'demo-2', title: 'Modern Systems', topic: 'Technology', score: 4, total: 5, percentage: 80, daysAgo: 15 },
  { attemptId: 'demo-3', title: 'World Capitals', topic: 'Geography', score: 7, total: 10, percentage: 70, daysAgo: 9 },
  { attemptId: 'demo-4', title: 'Quantum Basics', topic: 'Science', score: 9, total: 10, percentage: 90, daysAgo: 5 },
  { attemptId: 'demo-5', title: 'Cinema Classics', topic: 'Movies', score: 4, total: 5, percentage: 80, daysAgo: 2 },
  { attemptId: 'demo-6', title: 'Neural Networks', topic: 'Technology', score: 5, total: 5, percentage: 95, daysAgo: 0 },
];

const RANGE_TABS = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: 'all', label: 'All' },
];

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function HistoryPanel({ history = [], isDemo = false }) {
  const [range, setRange] = useState('30d');
  const [hoverIdx, setHoverIdx] = useState(null);

  const hasLiveHistory = Array.isArray(history) && history.length >= 2 && !isDemo;

  const pointsData = useMemo(() => {
    const now = new Date().getTime();
    const cutoffDays = range === '7d' ? 7 : range === '30d' ? 30 : 3650;

    if (hasLiveHistory) {
      const filtered = history
        .filter((item) => {
          const ts = new Date(item.createdAt).getTime();
          return now - ts <= cutoffDays * 86400000;
        })
        .slice(0, 12)
        .reverse();

      const source = filtered.length >= 2 ? filtered : history.slice(0, 12).reverse();
      return source.map((item) => ({
        id: item.attemptId,
        label: item.topic || item.title,
        percentage: item.percentage,
        score: item.score,
        total: item.total,
        dateLabel: new Date(item.createdAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
      }));
    }

    const demoFiltered = DEMO_SERIES.filter((d) => d.daysAgo <= cutoffDays);
    const source = demoFiltered.length >= 2 ? demoFiltered : DEMO_SERIES.slice(-3);
    return source.map((d) => {
      const dt = new Date(now - d.daysAgo * 86400000);
      return {
        id: d.attemptId,
        label: d.topic,
        percentage: d.percentage,
        score: d.score,
        total: d.total,
        dateLabel: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      };
    });
  }, [hasLiveHistory, history, range]);

  const width = 760;
  const height = 165;
  const padX = 36;
  const padTop = 24;
  const padBottom = 26;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = pointsData.map((pt, idx) => {
    const x =
      pointsData.length === 1
        ? width / 2
        : padX + (idx / (pointsData.length - 1)) * usableW;
    const y = padTop + ((100 - Math.max(0, Math.min(100, pt.percentage))) / 100) * usableH;
    return { ...pt, x, y, idx };
  });

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${height - padBottom} L ${coords[0].x} ${height - padBottom} Z`
      : '';

  let peakIndex = 0;
  coords.forEach((c, idx) => {
    if (c.percentage >= coords[peakIndex].percentage) peakIndex = idx;
  });
  const latestIndex = coords.length - 1;
  const activePoint = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : coords[latestIndex];

  return (
    <section className="rounded-t-[26px] border-t-2 border-[#0F0C0A] bg-[#0F0C0A] px-5 py-6 text-[#FAF5EF] sm:px-8 sm:py-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F05A28]" />
            <h2 className="font-display text-lg font-extrabold tracking-tight text-[#FAF5EF]">
              Score Trajectory
            </h2>
            {!hasLiveHistory && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#FAF5EF]/15 bg-[#FAF5EF]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFB347]">
                <Sparkles className="h-2.5 w-2.5" />
                Sample Curve
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#FAF5EF]/60">
            {activePoint
              ? `${activePoint.label} · ${activePoint.score}/${activePoint.total} (${activePoint.percentage}%) on ${activePoint.dateLabel}`
              : 'Complete quizzes to plot your accuracy curve.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <TapPillTabs
            size="sm"
            theme="dark"
            layoutId="history-drawer-range"
            value={range}
            onChange={setRange}
            tabs={RANGE_TABS}
          />
          <Link
            to="/history"
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#FAF5EF]/15 px-3 py-1.5 text-xs font-semibold text-[#FAF5EF]/80 hover:border-[#FAF5EF]/40 hover:text-[#FAF5EF] transition-colors"
          >
            Full Log
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* SVG dotted-line chart */}
      <div className="relative mt-4 w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[175px] w-full overflow-visible"
          role="img"
          aria-label="Score history curve"
        >
          <defs>
            <linearGradient id="obsidianAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F05A28" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F05A28" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal percentage guide lines */}
          {[0, 50, 100].map((pct) => {
            const y = padTop + ((100 - pct) / 100) * usableH;
            return (
              <g key={pct}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="rgba(250,245,239,0.08)"
                  strokeWidth="1"
                />
                <text
                  x={padX - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#FAF5EF]/40 text-[10px] font-semibold tabular-nums"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {/* Vertical grid lines aligned to data points */}
          {coords.map((pt) => (
            <line
              key={`v-${pt.id}-${pt.idx}`}
              x1={pt.x}
              y1={padTop}
              x2={pt.x}
              y2={height - padBottom}
              stroke="rgba(250,245,239,0.08)"
              strokeDasharray="2 5"
              strokeWidth="1"
            />
          ))}

          {/* Subtle gradient fill */}
          {areaPath && <path d={areaPath} fill="url(#obsidianAreaGrad)" />}

          {/* Dotted animated curve */}
          {linePath && (
            <motion.path
              key={`${range}-${coords.length}`}
              d={linePath}
              fill="none"
              stroke="#FAF5EF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="4 6"
              initial={{ pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {/* Data nodes + milestone pills */}
          {coords.map((pt, idx) => {
            const isPeak = idx === peakIndex;
            const isLatest = idx === latestIndex;
            const isHovered = idx === hoverIdx;
            const dotColor = isLatest ? '#F05A28' : isPeak ? '#FFB347' : '#FAF5EF';

            return (
              <g
                key={`pt-${pt.id}-${idx}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {(isPeak || isLatest || isHovered) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="11"
                    fill={dotColor}
                    opacity="0.22"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isPeak || isLatest || isHovered ? 5 : 3.5}
                  fill={dotColor}
                  stroke="#0F0C0A"
                  strokeWidth="2"
                />

                {/* Milestone Pill: Peak */}
                {isPeak && (
                  <g transform={`translate(${pt.x}, ${Math.max(12, pt.y - 16)})`}>
                    <rect
                      x="-32"
                      y="-11"
                      width="64"
                      height="18"
                      rx="9"
                      fill="#FFB347"
                    />
                    <text
                      x="0"
                      y="1.5"
                      textAnchor="middle"
                      className="fill-[#0F0C0A] text-[9.5px] font-extrabold tabular-nums"
                    >
                      Peak {pt.percentage}%
                    </text>
                  </g>
                )}

                {/* Milestone Pill: Latest (offset below if coinciding with Peak) */}
                {isLatest && (
                  <g
                    transform={`translate(${Math.min(width - 44, pt.x)}, ${
                      isPeak ? Math.min(height - 14, pt.y + 22) : Math.max(12, pt.y - 16)
                    })`}
                  >
                    <rect
                      x="-36"
                      y="-11"
                      width="72"
                      height="18"
                      rx="9"
                      fill="#F05A28"
                    />
                    <text
                      x="0"
                      y="1.5"
                      textAnchor="middle"
                      className="fill-[#FAF5EF] text-[9.5px] font-extrabold tabular-nums"
                    >
                      Latest {pt.percentage}%
                    </text>
                  </g>
                )}

                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-[#FAF5EF]/50 text-[10px] font-medium tabular-nums"
                >
                  {pt.dateLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Compact recent attempts strip */}
      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#FAF5EF]/10 pt-4 sm:grid-cols-3">
        {pointsData
          .slice(-3)
          .reverse()
          .map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-2xl border border-[#FAF5EF]/10 bg-[#FAF5EF]/5 px-3.5 py-2.5"
            >
              <div className="min-w-0 pr-2">
                <p className="truncate text-xs font-bold text-[#FAF5EF]">
                  {item.label}
                </p>
                <p className="text-[11px] text-[#FAF5EF]/55 tabular-nums">
                  {item.dateLabel} · {item.score}/{item.total}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#FAF5EF]/10 px-2.5 py-1 text-xs font-extrabold text-[#FFB347] tabular-nums">
                {item.percentage}%
              </span>
            </div>
          ))}
      </div>
    </section>
  );
}
