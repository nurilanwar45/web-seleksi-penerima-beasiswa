import { useState } from 'react';

const Y_TICKS = [1.0, 0.75, 0.5, 0.25, 0.0];

export default function ResultsChart({ results = [], quota = 1 }) {
  const [hoveredId, setHoveredId] = useState(null);

  if (!results.length) return null;

  const maxScore = Math.max(...results.map((r) => Number(r.score) || 0), 1);
  const scaleMax = maxScore > 1 ? Math.ceil(maxScore * 10) / 10 : 1.0;

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 shadow-2xs flex flex-col justify-between animate-enter">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Visualisasi Skor Preferensi
          </p>
          <h2 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
            Perbandingan Skor Akhir Mahasiswa (V<sub>i</sub>)
          </h2>
        </div>

        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--card-yellow)] text-amber-900 border border-[#DFBC73]/60">
          Emas = Peringkat 1
        </span>
      </div>

      {/* Vertical Bar Chart */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[420px]">
          <div className="flex gap-3">
            {/* Y-Axis labels */}
            <div className="flex flex-col justify-between h-52 py-0.5 text-[11px] font-mono text-gray-400 text-right select-none pr-1">
              {Y_TICKS.map((tick) => (
                <span key={tick}>{(tick * scaleMax).toFixed(2)}</span>
              ))}
            </div>

            {/* Plot Area */}
            <div className="relative flex-1 h-52">
              {/* Dashed Horizontal Gridlines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {Y_TICKS.map((tick) => (
                  <div
                    key={tick}
                    className="w-full border-t border-dashed border-gray-200"
                  />
                ))}
              </div>

              {/* Vertical Bars */}
              <div className="relative z-10 h-full flex items-end justify-around gap-3 px-2">
                {results.map((item, idx) => {
                  const score = Number(item.score) || 0;
                  const heightPct = Math.max(
                    Math.min((score / scaleMax) * 100, 100),
                    4
                  );
                  const isRankOne = item.rank === 1;
                  const isReview =
                    item.recommendation_status === 'Perlu tinjauan';
                  const isRecommended =
                    item.recommendation_status === 'Direkomendasikan';

                  let barColorClass = 'bg-slate-400';
                  if (isRankOne) {
                    barColorClass = 'bg-[#E2A538]'; // Warm gold like reference
                  } else if (isReview) {
                    barColorClass = 'bg-[var(--accent)]';
                  } else if (isRecommended) {
                    barColorClass = 'bg-[var(--primary)]';
                  }

                  const rowId = item.id || item.application_id || idx;
                  const isHovered = hoveredId === rowId;

                  return (
                    <div
                      key={rowId}
                      onMouseEnter={() => setHoveredId(rowId)}
                      onMouseLeave={() => setHoveredId(null)}
                      className="flex-1 max-w-[54px] h-full flex flex-col justify-end items-center group cursor-default"
                    >
                      <span
                        className={`text-[11px] font-mono font-bold mb-1.5 tabular-nums transition-colors ${
                          isHovered
                            ? 'text-[var(--sidebar-bg)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {score.toFixed(4)}
                      </span>
                      <div
                        className={`w-full rounded-t-xl animate-bar-rise transition-all duration-200 ${barColorClass} ${
                          isHovered ? 'brightness-95 shadow-sm' : ''
                        }`}
                        style={{
                          height: `${heightPct}%`,
                          animationDelay: `${idx * 65}ms`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* X-Axis Labels */}
          <div className="flex gap-3 mt-2.5">
            <div className="w-8 flex-shrink-0" />
            <div className="flex-1 flex items-start justify-around gap-3 px-2">
              {results.map((item, idx) => {
                const identity = item.student_identity_snapshot || {};
                const firstName = (identity.name || '-').split(' ').slice(0, 2).join(' ');
                return (
                  <div
                    key={item.id || item.application_id || idx}
                    className="flex-1 max-w-[78px] text-center"
                  >
                    <p className="text-xs font-bold text-[var(--text-primary)]">
                      #{item.rank}
                    </p>
                    <p
                      className="text-[11px] text-gray-500 truncate"
                      title={`${identity.name} (${identity.nim})`}
                    >
                      {firstName}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center gap-4 pt-3 mt-3 border-t border-[var(--border)] text-[11px] text-gray-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#E2A538]" />
          Peringkat 1
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[var(--primary)]" />
          Direkomendasikan (Kuota {quota})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-slate-400" />
          Di luar kuota
        </span>
      </div>
    </div>
  );
}
