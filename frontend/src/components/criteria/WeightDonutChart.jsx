import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

// Harmonious campus theme palette (#256C5E, #DFBC73, #182E40, #5A9486, #4A6B82, #24594F)
export const CRITERIA_THEME_COLORS = [
  '#256C5E', // C1 - Hijau Utama
  '#DFBC73', // C2 - Kuning Emas Hangat
  '#182E40', // C3 - Biru Tua Slate
  '#5A9486', // C4 - Sage Lembut
  '#4A6B82', // C5 - Steel Blue
  '#24594F', // C6 - Hijau Tua Banner
  '#8FA6B5', // Fallback
];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export default function WeightDonutChart({
  criteria = [],
  showEditLink = false,
  centerMode = 'percent',
}) {
  const [hoveredCode, setHoveredCode] = useState(null);

  if (!criteria.length) return null;

  const normalized = criteria.map((c, idx) => ({
    id: c.id || c.code || idx,
    code: c.code || `C${idx + 1}`,
    name: c.name || '-',
    type: c.type || 'benefit',
    weight: Math.max(0, Number(c.weight_percent ?? c.weight ?? 0) || 0),
    color: CRITERIA_THEME_COLORS[idx % CRITERIA_THEME_COLORS.length],
  }));

  const totalWeight = normalized.reduce((sum, item) => sum + item.weight, 0);
  const safeTotal = totalWeight > 0 ? totalWeight : 100;
  const nonZeroCount = normalized.filter((item) => item.weight > 0).length;
  const gapDeg = nonZeroCount > 1 ? 3.5 : 0;

  let currentAngle = 0;
  const segments = normalized.map((item) => {
    const sweep = (item.weight / safeTotal) * 360;
    const startAngle = currentAngle + gapDeg / 2;
    const endAngle = currentAngle + Math.max(sweep - gapDeg / 2, 0);
    currentAngle += sweep;
    return {
      ...item,
      sweep,
      startAngle,
      endAngle,
    };
  });

  const hoveredItem = segments.find((s) => s.code === hoveredCode);
  const isTotalValid = Math.abs(totalWeight - 100) <= 0.01;

  const centerValue = hoveredItem
    ? `${hoveredItem.weight.toFixed(1)}%`
    : centerMode === 'fraction'
    ? (totalWeight / 100).toFixed(2)
    : `${totalWeight.toFixed(totalWeight % 1 === 0 ? 0 : 1)}%`;

  const centerSub = hoveredItem ? hoveredItem.code : 'TOTAL BOBOT';

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-6 shadow-2xs animate-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Distribusi Bobot (W<sub>j</sub>)
        </h2>

        {showEditLink && (
          <Link
            to="/kriteria"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-white hover:bg-gray-50 text-xs font-semibold text-[var(--text-primary)] transition-colors"
          >
            <span>Atur Bobot</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      <div className="flex flex-col md:flex-row items-center gap-8">
        {/* SVG Donut */}
        <div className="relative w-48 h-48 flex-shrink-0">
          <svg viewBox="0 0 180 180" className="w-full h-full">
            <circle
              cx="90"
              cy="90"
              r="64"
              fill="none"
              stroke="#EDF2F5"
              strokeWidth="24"
            />
            {segments.map((seg) => {
              if (seg.weight <= 0 || seg.endAngle <= seg.startAngle) return null;
              if (seg.sweep >= 359.9) {
                return (
                  <circle
                    key={seg.code}
                    cx="90"
                    cy="90"
                    r="64"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredCode === seg.code ? 28 : 24}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredCode(seg.code)}
                    onMouseLeave={() => setHoveredCode(null)}
                  />
                );
              }
              return (
                <path
                  key={seg.code}
                  d={describeDonutArc(90, 90, 64, seg.startAngle, seg.endAngle)}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={hoveredCode === seg.code ? 28 : 24}
                  strokeLinecap="butt"
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredCode(seg.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">
              {centerSub}
            </span>
            <span
              className={`text-2xl font-bold tabular-nums ${
                !isTotalValid && !hoveredItem
                  ? 'text-red-600'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {centerValue}
            </span>
          </div>
        </div>

        {/* 2-Column Legend Grid */}
        <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {segments.map((seg) => {
            const isActive = hoveredCode === seg.code;
            return (
              <div
                key={seg.code}
                onMouseEnter={() => setHoveredCode(seg.code)}
                onMouseLeave={() => setHoveredCode(null)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-default ${
                  isActive
                    ? 'bg-white border-[var(--primary)] shadow-2xs'
                    : 'bg-[#F7FAFC] border-[var(--border)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-bold text-[var(--text-primary)] flex-shrink-0">
                    {seg.code}
                  </span>
                  <span className="text-gray-600 truncate">{seg.name}</span>
                </div>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums flex-shrink-0">
                  {seg.weight.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
