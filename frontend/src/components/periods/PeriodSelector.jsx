import { usePeriod } from '../../hooks/usePeriod';

export default function PeriodSelector() {
  const { periods, activePeriod, setActivePeriod, periodsLoading } = usePeriod();

  if (periodsLoading && periods.length === 0) {
    return (
      <span className="text-xs text-gray-400">Memuat periode...</span>
    );
  }

  if (!periods.length) {
    return (
      <span className="text-xs text-gray-400 hidden sm:inline">
        Belum ada periode
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="header-period-select" className="sr-only">
        Pilih periode seleksi aktif
      </label>
      <select
        id="header-period-select"
        value={activePeriod?.id || ''}
        onChange={(e) => {
          const selected = periods.find(
            (p) => String(p.id) === e.target.value
          );
          if (selected) setActivePeriod(selected);
        }}
        className="max-w-[180px] sm:max-w-[230px] text-xs sm:text-sm px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-gray-50 text-[var(--text-primary)] font-medium focus:outline-none focus:ring-2 focus:ring-[var(--primary)] truncate"
      >
        {periods.map((period) => (
          <option key={period.id} value={period.id}>
            {period.name} ({period.academic_year})
          </option>
        ))}
      </select>
    </div>
  );
}

