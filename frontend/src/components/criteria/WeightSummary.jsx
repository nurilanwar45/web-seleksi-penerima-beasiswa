import { CheckCircle2, AlertCircle } from 'lucide-react';

export default function WeightSummary({ totalWeight, isValid }) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
        isValid
          ? 'bg-[var(--card-green)] border-green-200'
          : 'bg-red-50 border-red-200'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isValid ? (
          <CheckCircle2 className="w-5 h-5 text-[var(--primary)] flex-shrink-0" />
        ) : (
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
        )}
        <span
          className={`text-sm font-semibold ${
            isValid ? 'text-green-900' : 'text-red-800'
          }`}
        >
          Total Bobot: {totalWeight.toFixed(2).replace(/\.00$/, '')}%
        </span>
      </div>

      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${
          isValid
            ? 'bg-white text-[var(--primary)] border border-green-200'
            : 'bg-white text-red-700 border border-red-200'
        }`}
      >
        {isValid ? 'Valid (100%)' : `Harus 100% (selisih ${(totalWeight - 100).toFixed(2)}%)`}
      </span>
    </div>
  );
}
