import { Calculator } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';

export default function MethodSelector({
  quota,
  onQuotaChange,
  onCalculate,
  canEditConfig = false,
  canCalculate = false,
  calculating = false,
  savingConfig = false,
  hasBlockers = false,
}) {
  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 animate-enter">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-[var(--text-primary)]">
            Metode Perhitungan
          </span>
          <div className="px-3 py-2 text-sm rounded-lg border border-[var(--border)] bg-gray-50 font-semibold text-[var(--primary)]">
            SAW (Simple Additive Weighting)
          </div>
        </div>

        <Input
          label="Kuota Penerima"
          type="number"
          min="1"
          step="1"
          value={quota}
          disabled={!canEditConfig || savingConfig}
          onChange={(e) => onQuotaChange(e.target.value)}
        />

        <div className="flex md:justify-end">
          {canCalculate && (
            <Button
              onClick={onCalculate}
              loading={calculating}
              disabled={hasBlockers || savingConfig}
              className="w-full md:w-auto"
            >
              <Calculator className="w-4 h-4" />
              Hitung Peringkat SAW
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
