import { useState } from 'react';
import { ChevronDown, ChevronUp, Layers, Grid3X3, Percent, Calculator } from 'lucide-react';
import Tooltip from '../ui/Tooltip';
import { CRITERIA_THEME_COLORS } from '../criteria/WeightDonutChart';
import { formatNumber } from '../../utils/formatters';

const TABS = [
  { id: 'weights', label: '1. Bobot (W)', icon: Percent },
  { id: 'initial', label: '2. Matriks Awal (X)', icon: Grid3X3 },
  { id: 'normalized', label: '3. Normalisasi (R)', icon: Layers },
  { id: 'weighted', label: '4. Kontribusi & Skor (V)', icon: Calculator },
];

export default function CalculationDetails({ run }) {
  const [expanded, setExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState('weights');

  if (!run) return null;

  const config = run.configuration_snapshot || {};
  const criteriaEntries = Object.entries(config.criteria || {});
  const inputRows = run.input_snapshot || [];
  const details = run.calculation_details || {};
  const normalizedMatrix = details.normalized_matrix || {};
  const scores = details.scores || {};

  // Compute column min/max to highlight reference extrema in Initial Matrix
  const columnExtrema = {};
  criteriaEntries.forEach(([cId, c]) => {
    const vals = inputRows.map((r) => Number(r.values?.[cId] ?? 0));
    if (vals.length) {
      columnExtrema[cId] = c.type === 'cost' ? Math.min(...vals) : Math.max(...vals);
    }
  });

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] shadow-2xs overflow-hidden animate-enter-delay-2">
      {/* Header Toggle */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-[#F9FBFD] hover:bg-[#F3F7FA] transition-colors border-b border-[var(--border)]"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center">
            <Calculator className="w-4 h-4 text-[var(--primary)]" />
          </div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Detail Langkah Perhitungan SAW
            </h3>
            <Tooltip
              label="Rumus SAW"
              content="Benefit: r_ij = x_ij / max(x_j). Cost: r_ij = min(x_j) / x_ij. Skor akhir: V_i = Σ(w_j × r_ij)."
            />
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-gray-500 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="p-5 space-y-5">
          {/* Pill Tabs */}
          <div className="flex flex-wrap gap-2 p-1.5 bg-[#F2F6F9] rounded-xl border border-[var(--border)]">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[var(--sidebar-bg)] text-white shadow-xs'
                      : 'text-gray-600 hover:text-[var(--text-primary)] hover:bg-white/70'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-[var(--accent)]' : 'text-gray-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Weights */}
          {activeTab === 'weights' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 animate-enter">
              {criteriaEntries.map(([cId, c], idx) => {
                const accentColor =
                  CRITERIA_THEME_COLORS[idx % CRITERIA_THEME_COLORS.length];
                return (
                  <div
                    key={cId}
                    className="p-4 rounded-xl border border-[var(--border)] bg-[#FAFBFD] flex items-start justify-between gap-3"
                    style={{ borderLeftWidth: '4px', borderLeftColor: accentColor }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--sidebar-bg)]">
                          {c.code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            c.type === 'cost'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {c.type}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[var(--text-primary)] mt-1 truncate">
                        {c.name}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-bold font-mono text-[var(--text-primary)] tabular-nums">
                        {Number(c.weight_percent).toFixed(0)}%
                      </p>
                      <p className="text-[11px] font-mono text-gray-400">
                        w = {(Number(c.weight_percent) / 100).toFixed(2)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tab 2: Initial Matrix */}
          {activeTab === 'initial' && (
            <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] animate-enter">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#4A6B82] text-xs font-bold text-white border-b-2 border-[#256C5E]">
                    <tr>
                      <th className="px-4 py-3">Mahasiswa</th>
                      {criteriaEntries.map(([cId, c]) => (
                        <th key={cId} className="px-4 py-3 text-right whitespace-nowrap">
                          {c.code}{' '}
                          <span className="text-[10px] font-normal text-slate-100/80">
                            ({c.type === 'cost' ? 'min' : 'max'})
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {inputRows.map((row) => (
                      <tr key={row.application_id} className="hover:bg-gray-50/70">
                        <td className="px-4 py-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                          {row.student?.name}{' '}
                          <span className="text-xs text-gray-400 font-mono">
                            ({row.student?.nim})
                          </span>
                        </td>
                        {criteriaEntries.map(([cId]) => {
                          const rawVal = Number(row.values?.[cId] ?? 0);
                          const isExtremum = rawVal === columnExtrema[cId];
                          return (
                            <td
                              key={cId}
                              className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${
                                isExtremum
                                  ? 'font-bold text-[var(--primary)] bg-[var(--card-green)]/50'
                                  : 'text-gray-700'
                              }`}
                            >
                              {formatNumber(rawVal, rawVal % 1 !== 0 ? 2 : 0)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
          )}

          {/* Tab 3: Normalized Matrix */}
          {activeTab === 'normalized' && (
            <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] animate-enter">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#4A6B82] text-xs font-bold text-white border-b-2 border-[#256C5E]">
                  <tr>
                    <th className="px-4 py-3">Mahasiswa</th>
                    {criteriaEntries.map(([cId, c]) => (
                      <th key={cId} className="px-4 py-3 text-right whitespace-nowrap">
                        r<sub>{c.code}</sub>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {inputRows.map((row) => (
                    <tr key={row.application_id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                        {row.student?.name}
                      </td>
                      {criteriaEntries.map(([cId]) => {
                        const rVal = Number(
                          normalizedMatrix[row.application_id]?.[cId] ?? 0
                        );
                        return (
                          <td
                            key={cId}
                            className={`px-4 py-3 text-right font-mono text-xs tabular-nums ${
                              Math.abs(rVal - 1) < 1e-6
                                ? 'font-bold text-[var(--primary)]'
                                : 'text-gray-700'
                            }`}
                          >
                            {rVal.toFixed(4)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 4: Weighted Contributions & Final Score */}
          {activeTab === 'weighted' && (
            <div className="w-full overflow-x-auto rounded-xl border border-[var(--border)] animate-enter">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#4A6B82] text-xs font-bold text-white border-b-2 border-[#256C5E]">
                  <tr>
                    <th className="px-4 py-3">Mahasiswa</th>
                    {criteriaEntries.map(([cId, c]) => (
                      <th key={cId} className="px-4 py-3 text-right whitespace-nowrap">
                        {c.code} ({Number(c.weight_percent).toFixed(0)}%)
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right bg-[#256C5E] text-white whitespace-nowrap">
                      Total V<sub>i</sub>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {inputRows.map((row) => {
                    const totalVi = Number(scores[row.application_id] ?? 0);
                    return (
                      <tr key={row.application_id} className="hover:bg-gray-50/70">
                        <td className="px-4 py-3 font-medium text-[var(--text-primary)] whitespace-nowrap">
                          {row.student?.name}
                        </td>
                        {criteriaEntries.map(([cId, c]) => {
                          const rVal = Number(
                            normalizedMatrix[row.application_id]?.[cId] ?? 0
                          );
                          const wFrac = Number(c.weight_percent) / 100;
                          const contrib = wFrac * rVal;
                          return (
                            <td
                              key={cId}
                              className="px-4 py-3 text-right font-mono text-xs text-gray-700 tabular-nums"
                            >
                              {contrib.toFixed(4)}
                            </td>
                          );
                        })}
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-[var(--sidebar-bg)] bg-[var(--card-yellow)]/50 tabular-nums">
                          {totalVi.toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
