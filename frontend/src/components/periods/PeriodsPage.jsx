import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Plus, ArrowRight, CheckCircle2 } from 'lucide-react';
import { createPeriod } from '../../api/periods';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import StatusBadge from '../ui/StatusBadge';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import PeriodModal from './PeriodModal';

export default function PeriodsPage() {
  const { isAdmin } = useAuth();
  const {
    periods,
    periodsLoading,
    refreshPeriods,
    activePeriod,
    setActivePeriod,
  } = usePeriod();
  const { addNotification } = useNotification();

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleCreate = async (payload) => {
    setSaving(true);
    try {
      const { data } = await createPeriod(payload);
      const created = data.data;
      addNotification(`Periode "${created.name}" berhasil dibuat.`);
      setModalOpen(false);
      await refreshPeriods(created.id);
    } finally {
      setSaving(false);
    }
  };

  if (periodsLoading && periods.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Periode Seleksi
        </h1>
        {isAdmin && (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Buat Periode Baru
          </Button>
        )}
      </div>

      {periods.length === 0 ? (
        <div className="bg-white rounded-xl border border-[var(--border)]">
          <EmptyState
            icon={Calendar}
            title="Belum ada periode seleksi"
            description="Buat periode seleksi pertama untuk mengatur kriteria, peserta, dan perhitungan."
            actionLabel={isAdmin ? 'Buat Periode Baru' : undefined}
            onAction={isAdmin ? () => setModalOpen(true) : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {periods.map((period) => {
            const isActive = activePeriod?.id === period.id;
            return (
              <div
                key={period.id}
                className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isActive
                    ? 'border-[var(--primary)] ring-1 ring-[var(--primary)]/20'
                    : 'border-[var(--border)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-[var(--text-primary)]">
                        {period.name}
                      </h2>
                      <p className="text-xs text-gray-500">
                        Tahun Akademik {period.academic_year} &middot; Revisi #{period.revision}
                      </p>
                    </div>
                    <StatusBadge status={period.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                    <div className="bg-gray-50 rounded-lg p-2.5">
                      <span className="text-gray-500 block">Metode</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {period.method || 'Belum dipilih'}
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2.5">
                      <span className="text-gray-500 block">Kuota</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {period.quota} orang
                      </span>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-2.5">
                      <span className="text-gray-500 block">Peserta</span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {period.applications_count ?? '-'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary)]">
                      <CheckCircle2 className="w-4 h-4" />
                      Periode aktif saat ini
                    </span>
                  ) : (
                    <button
                      onClick={() => setActivePeriod(period)}
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      Jadikan periode aktif
                    </button>
                  )}

                  <Link
                    to={`/periode/${period.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--primary)]"
                  >
                    Kelola Detail
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PeriodModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
        existingPeriods={periods}
        loading={saving}
      />
    </div>
  );
}

