import { useState, useEffect, useCallback } from 'react';
import { Save, RotateCcw, Settings } from 'lucide-react';
import { getCriteria, updateCriteriaBatch } from '../../api/criteria';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import Tooltip from '../ui/Tooltip';
import CriteriaForm from './CriteriaForm';
import WeightSummary from './WeightSummary';
import WeightDonutChart from './WeightDonutChart';

export default function CriteriaPage() {
  const { isAdmin } = useAuth();
  const { activePeriod, refreshPeriods } = usePeriod();
  const { addNotification } = useNotification();

  const [savedCriteria, setSavedCriteria] = useState([]);
  const [draftCriteria, setDraftCriteria] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCriteria = useCallback(async () => {
    if (!activePeriod?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await getCriteria(activePeriod.id);
      const list = data.data || [];
      setSavedCriteria(list);
      setDraftCriteria(list.map((c) => ({ ...c })));
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memuat kriteria periode.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [activePeriod?.id, addNotification]);

  useEffect(() => {
    loadCriteria();
  }, [loadCriteria]);

  const totalWeight = draftCriteria.reduce((acc, item) => {
    const val = parseFloat(item.weight_percent);
    return acc + (isNaN(val) ? 0 : val);
  }, 0);

  const allWeightsInRange = draftCriteria.every((item) => {
    const val = parseFloat(item.weight_percent);
    return item.weight_percent !== '' && !isNaN(val) && val >= 0 && val <= 100;
  });

  const isWeightValid =
    allWeightsInRange && Math.abs(totalWeight - 100) <= 0.001;

  const isDirty =
    JSON.stringify(
      draftCriteria.map((c) => ({
        type: c.type,
        weight_percent: Number(c.weight_percent),
      }))
    ) !==
    JSON.stringify(
      savedCriteria.map((c) => ({
        type: c.type,
        weight_percent: Number(c.weight_percent),
      }))
    );

  const isLocked = activePeriod?.status === 'finalized';
  const readOnly = !isAdmin || isLocked;

  const handleSave = async () => {
    if (!isWeightValid || readOnly) return;
    setSaving(true);
    try {
      const payload = {
        criteria: draftCriteria.map((c, idx) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          type: c.type,
          weight_percent: Number(c.weight_percent),
          unit: c.unit,
          min_value: c.min_value,
          max_value: c.max_value,
          integer_only: c.integer_only,
          sort_order: c.sort_order ?? idx + 1,
        })),
      };

      const { data } = await updateCriteriaBatch(activePeriod.id, payload);
      const updated = data.data || [];
      setSavedCriteria(updated);
      setDraftCriteria(updated.map((c) => ({ ...c })));
      addNotification('Pengaturan kriteria dan bobot berhasil disimpan.');
      await refreshPeriods(activePeriod.id);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menyimpan pengaturan kriteria.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDraft = () => {
    setDraftCriteria(savedCriteria.map((c) => ({ ...c })));
  };

  if (!activePeriod) {
    return (
      <div className="bg-white rounded-xl border border-[var(--border)]">
        <EmptyState
          icon={Settings}
          title="Kriteria belum siap"
          description="Muat ulang halaman untuk menyiapkan konfigurasi kriteria SAW."
        />
      </div>
    );
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            Kriteria &amp; Bobot
          </h1>
          <Tooltip
            label="Kebijakan Kriteria"
            position="bottom"
            content="Bobot awal (30/20/10/15/15/10%) merupakan usulan simulasi. Rubrik C3 & C4 perlu disepakati sebelum penggunaan nyata."
          />
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            {isDirty && (
              <Button
                variant="secondary"
                onClick={handleResetDraft}
                disabled={saving}
              >
                <RotateCcw className="w-4 h-4" />
                Reset Draf
              </Button>
            )}
            <Button
              onClick={handleSave}
              disabled={!isWeightValid || !isDirty}
              loading={saving}
            >
              <Save className="w-4 h-4" />
              Simpan Pengaturan
            </Button>
          </div>
        )}
      </div>

      <WeightSummary totalWeight={totalWeight} isValid={isWeightValid} />

      <CriteriaForm
        criteria={draftCriteria}
        onChange={setDraftCriteria}
        readOnly={readOnly}
      />

      <WeightDonutChart criteria={draftCriteria} centerMode="percent" />
    </div>
  );
}
