import { useState } from 'react';
import { Trophy, Users, Search } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';

export default function ResultsTable({ results = [], quota = 1 }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const maxScore = Math.max(...results.map((r) => Number(r.score) || 0), 0.0001);

  const filtered = results.filter((item) => {
    const identity = item.student_identity_snapshot || {};
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (identity.name || '').toLowerCase().includes(q) ||
      (identity.nim || '').toLowerCase().includes(q) ||
      (identity.study_program || '').toLowerCase().includes(q);
    const matchStatus =
      statusFilter === 'ALL' || item.recommendation_status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="bg-white rounded-2xl border border-[#D4DFE6] shadow-[0_12px_32px_rgba(24,46,64,0.065)] overflow-hidden animate-enter-delay-1">
      {/* Card Header with Search & Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-4 border-b border-[#E3EBF0] bg-[#F8FBFD]">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Daftar Peringkat &amp; Status Kelayakan
          </h2>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[var(--border)] text-[11px] font-medium text-gray-600">
            <Users className="w-3 h-3 text-[var(--primary)]" />
            {results.length}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--card-yellow)] border border-[var(--accent)]/60 text-[11px] font-semibold text-[var(--sidebar-bg)]">
            <Trophy className="w-3 h-3 text-amber-700" />
            Kuota {quota}
          </span>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIM..."
              aria-label="Cari hasil seleksi"
              className="pl-8 pr-3 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-white w-48 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status kelayakan"
            className="px-3 py-1.5 text-xs font-medium border border-[var(--border)] rounded-lg bg-white text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          >
            <option value="ALL">Semua Status</option>
            <option value="Direkomendasikan">Direkomendasikan</option>
            <option value="Perlu tinjauan">Perlu tinjauan</option>
            <option value="Tidak direkomendasikan">Tidak direkomendasikan</option>
          </select>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="w-full overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#4A6B82] text-[11px] font-bold text-white uppercase tracking-wider border-b-2 border-[#256C5E]">
            <tr>
              <th className="px-5 py-3.5 whitespace-nowrap">Peringkat</th>
              <th className="px-5 py-3.5 whitespace-nowrap">NIM</th>
              <th className="px-5 py-3.5 whitespace-nowrap">Mahasiswa</th>
              <th className="px-5 py-3.5 whitespace-nowrap min-w-[190px]">
                Skor Akhir (V<sub>i</sub>)
              </th>
              <th className="px-5 py-3.5 whitespace-nowrap text-right">Persentase</th>
              <th className="px-5 py-3.5 whitespace-nowrap text-right">
                Status Kelayakan
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3EBF0]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-8 text-center text-xs text-gray-500"
                >
                  Tidak ada peserta yang cocok dengan filter pencarian.
                </td>
              </tr>
            ) : (
              filtered.map((item) => {
                const identity = item.student_identity_snapshot || {};
                const score = Number(item.score) || 0;
                const scorePct = Math.min((score / maxScore) * 100, 100);
                const isFirst = item.rank === 1;
                const isRecommended =
                  item.recommendation_status === 'Direkomendasikan';

                // Clean 1-2 tone row styling: highlight Rank #1 softly, crisp alternating white otherwise
                const rowBg = isFirst
                  ? 'bg-[#F4FAF7] hover:bg-[#EBF6F0]'
                  : 'bg-white even:bg-[#F8FBFD] hover:bg-[#EFF5F8]';

                return (
                  <tr
                    key={item.id || item.application_id}
                    className={`transition-colors ${rowBg}`}
                  >
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-xs font-bold tabular-nums ${
                          isFirst
                            ? 'bg-[var(--accent)] text-[var(--sidebar-bg)] shadow-2xs'
                            : isRecommended
                            ? 'bg-[var(--primary)] text-white'
                            : 'bg-[#E9EFF4] text-gray-600'
                        }`}
                      >
                        #{item.rank}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#3C5366]">
                      {identity.nim || '-'}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {identity.name || '-'}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-white/80 border border-[var(--border)] text-gray-600">
                          {identity.study_program || '-'}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums w-14">
                          {score.toFixed(4)}
                        </span>
                        <div className="flex-1 h-2 bg-black/[0.06] rounded-full overflow-hidden min-w-[80px]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isFirst
                                ? 'bg-[var(--accent)]'
                                : isRecommended
                                ? 'bg-[var(--primary)]'
                                : 'bg-slate-400'
                            }`}
                            style={{ width: `${scorePct}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {(score * 100).toFixed(2)}%
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <StatusBadge status={item.recommendation_status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
