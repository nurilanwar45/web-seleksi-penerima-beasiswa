import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  AlertTriangle,
  Info,
  RefreshCw,
  ArrowRight,
  Printer,
} from 'lucide-react';
import { calculate, getResults } from '../../api/calculations';
import { updatePeriod } from '../../api/periods';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import Tooltip from '../ui/Tooltip';
import MethodSelector from './MethodSelector';
import ScoreBar3D from './ScoreBar3D';
import WeightDonut3D from './WeightDonut3D';
import ResultsTable from './ResultsTable';
import CalculationDetails from './CalculationDetails';
import ExportButton from './ExportButton';
import PrintReport from './PrintReport';

export default function ResultsPage() {
  const { isAdmin, user } = useAuth();
  const { activePeriod, refreshPeriods } = usePeriod();
  const { addNotification } = useNotification();

  const [payload, setPayload] = useState(null);
  const [quotaDraft, setQuotaDraft] = useState('1');
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const autoCalcKeyRef = useRef(null);

  const loadResults = useCallback(async () => {
    if (!activePeriod?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await getResults(activePeriod.id);
      setPayload(data);
      setQuotaDraft(String(data.period?.quota ?? 1));
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memuat hasil seleksi.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [activePeriod?.id, addNotification]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const handleCalculate = useCallback(
    async (silent = false) => {
      if (!activePeriod?.id) return;
      setCalculating(true);
      try {
        if (payload?.period?.method !== 'SAW') {
          await updatePeriod(activePeriod.id, { method: 'SAW' });
        }
        await calculate(activePeriod.id);
        if (!silent) {
          addNotification('Perhitungan peringkat SAW berhasil diperbarui.');
        }
        await Promise.all([loadResults(), refreshPeriods(activePeriod.id)]);
      } catch (err) {
        addNotification(
          err.response?.data?.message || 'Perhitungan gagal dijalankan.',
          'error'
        );
      } finally {
        setCalculating(false);
      }
    },
    [activePeriod?.id, payload?.period?.method, addNotification, loadResults, refreshPeriods]
  );

  // Auto-calculate SAW when data is complete & fresh calculation is needed
  useEffect(() => {
    if (loading || calculating || !isAdmin || !activePeriod?.id || !payload) {
      return;
    }
    const blockers = (payload.blockers || []).filter(
      (b) => b.code !== 'METHOD_NOT_SELECTED'
    );
    const needsCalc = !payload.calculation_run || !!payload.is_stale;
    const isLocked = payload.period?.status === 'finalized';
    const key = `${activePeriod.id}:${payload.period?.revision}:${needsCalc}`;

    if (
      !isLocked &&
      needsCalc &&
      blockers.length === 0 &&
      autoCalcKeyRef.current !== key
    ) {
      autoCalcKeyRef.current = key;
      handleCalculate(true);
    }
  }, [loading, calculating, isAdmin, activePeriod?.id, payload, handleCalculate]);

  const handleQuotaChange = async (val) => {
    setQuotaDraft(val);
    const num = Number(val);
    if (!isAdmin || !activePeriod?.id || !Number.isInteger(num) || num < 1) {
      return;
    }

    setSavingConfig(true);
    try {
      await updatePeriod(activePeriod.id, {
        method: 'SAW',
        quota: num,
      });
      const visibleBlockers = (payload?.blockers || []).filter(
        (b) => b.code !== 'METHOD_NOT_SELECTED'
      );
      if (visibleBlockers.length === 0 && payload?.period?.status !== 'finalized') {
        await calculate(activePeriod.id);
      }
      addNotification('Kuota penerima dan peringkat SAW diperbarui.');
      await Promise.all([loadResults(), refreshPeriods(activePeriod.id)]);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memperbarui kuota.',
        'error'
      );
    } finally {
      setSavingConfig(false);
    }
  };

  if (!activePeriod) {
    return (
      <div className="bg-white rounded-xl border border-[var(--border)]">
        <EmptyState
          icon={Award}
          title="Belum ada hasil seleksi"
          description="Tambahkan mahasiswa dan lengkapi nilainya untuk melihat hasil perhitungan SAW."
        />
      </div>
    );
  }

  if (loading) return <LoadingSpinner />;

  const periodInfo = payload?.period || activePeriod;
  const isStale = !!payload?.is_stale;
  const blockers = (payload?.blockers || []).filter(
    (b) => b.code !== 'METHOD_NOT_SELECTED'
  );
  const run = payload?.calculation_run;
  const isFinalized = periodInfo.status === 'finalized';

  const hasTieReview = run?.results?.some(
    (r) => r.recommendation_status === 'Perlu tinjauan'
  );
  const showVisualizations = !!run && !isStale;

  return (
    <>
      <div className="space-y-5 print:hidden">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Hasil Seleksi (SAW)
            </h1>
            <Tooltip
              label="Catatan Simulasi"
              position="bottom"
              content="Rekomendasi dihasilkan dari perhitungan metode SAW. Penentuan penerima akhir tetap memerlukan keputusan penanggung jawab."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => window.print()}
              disabled={!showVisualizations}
            >
              <Printer className="w-4 h-4" />
              Cetak Laporan
            </Button>
            <ExportButton
              periodId={activePeriod.id}
              disabled={!run || isStale}
            />
          </div>
        </div>

      {/* TOP SECTION: 2 3D Visualizations (when results are valid) */}
      {showVisualizations && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <div className="xl:col-span-7">
            <ScoreBar3D
              results={run.results || []}
              quota={run.quota_snapshot}
            />
          </div>
          <div className="xl:col-span-5">
            <WeightDonut3D
              criteria={Object.values(
                run.configuration_snapshot?.criteria || {}
              )}
              showEditLink={isAdmin}
            />
          </div>
        </div>
      )}

      {/* Method & Quota Controls */}
      <MethodSelector
        quota={quotaDraft}
        onQuotaChange={handleQuotaChange}
        onCalculate={() => handleCalculate(false)}
        canEditConfig={isAdmin && !isFinalized}
        canCalculate={isAdmin && !isFinalized}
        calculating={calculating}
        savingConfig={savingConfig}
        hasBlockers={blockers.length > 0}
      />

      {/* Blockers */}
      {!isFinalized && blockers.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
              Perhitungan menunggu data nilai lengkap
            </div>
            <ul className="list-disc pl-6 text-xs text-amber-900 space-y-1">
              {blockers.map((b, idx) => (
                <li key={idx}>{b.message}</li>
              ))}
            </ul>
          </div>
          <Link
            to="/penilaian"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-95 transition-opacity flex-shrink-0 self-start sm:self-center"
          >
            <span>Lengkapi di Penilaian</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Stale warning (shown e.g. to assessor before admin recalculates) */}
      {isStale && run && blockers.length === 0 && !isAdmin && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900">
          <RefreshCw className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>Data baru telah ditambahkan dan menunggu pembaruan hasil oleh Admin.</span>
        </div>
      )}

      {!run ? (
        <div className="bg-white rounded-xl border border-[var(--border)]">
          <EmptyState
            icon={Award}
            title={calculating ? 'Menghitung peringkat SAW...' : 'Belum ada hasil perhitungan'}
            description={
              blockers.length > 0
                ? blockers[0].message
                : 'Klik "Hitung Peringkat SAW" untuk menampilkan visualisasi dan peringkat.'
            }
          />
        </div>
      ) : isStale ? (
        <div className="bg-white rounded-xl border border-[var(--border)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {calculating
              ? 'Memperbarui hasil perhitungan SAW...'
              : 'Lengkapi nilai mahasiswa di halaman Penilaian agar hasil terbaru ditampilkan.'}
          </p>
        </div>
      ) : (
        <>
          {hasTieReview && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[var(--card-yellow)] border border-amber-200 text-xs text-amber-900">
              <Info className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                Terdapat skor identik di batas kuota yang ditandai{' '}
                <strong>Perlu tinjauan</strong>.
              </span>
            </div>
          )}

          {/* Ranked Table */}
          <ResultsTable
            results={run.results || []}
            quota={run.quota_snapshot}
          />

          {/* Step-by-Step SAW Breakdown */}
          <CalculationDetails run={run} />
        </>
      )}
      </div>

      {/* Print-Only Formal A4 Report */}
      {showVisualizations && (
        <PrintReport run={run} userName={user?.name} />
      )}
    </>
  );
}
