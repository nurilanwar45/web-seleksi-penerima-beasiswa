import { formatCurrency } from '../../utils/formatters';

export default function AssessmentInput({
  value,
  criterion,
  error,
  disabled = false,
  onChange,
  studentName,
}) {
  const isCurrency =
    criterion.code === 'C2' ||
    (criterion.unit && criterion.unit.toLowerCase().includes('rupiah'));

  const numVal =
    value !== '' && value !== null && value !== undefined ? Number(value) : null;

  return (
    <div className="min-w-[130px]">
      <input
        type="number"
        step={criterion.integer_only ? '1' : '0.01'}
        min={criterion.min_value ?? undefined}
        max={criterion.max_value ?? undefined}
        disabled={disabled}
        value={value === null || value === undefined ? '' : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Kosong"
        aria-label={`${criterion.name} untuk ${studentName}`}
        className={`w-full px-2.5 py-1.5 text-sm border rounded-lg bg-white transition-colors
          disabled:bg-gray-100 disabled:text-gray-500 focus:outline-none focus:ring-2
          ${
            error
              ? 'border-red-400 bg-red-50/40 focus:ring-red-400'
              : 'border-[var(--border)] focus:ring-[var(--primary)]'
          }`}
      />
      {error ? (
        <p className="text-[11px] text-red-600 mt-1 leading-tight">{error}</p>
      ) : isCurrency && numVal !== null && !isNaN(numVal) ? (
        <p className="text-[11px] text-gray-500 mt-1 leading-tight">
          {formatCurrency(numVal)}
        </p>
      ) : null}
    </div>
  );
}

