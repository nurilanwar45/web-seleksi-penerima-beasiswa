import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import {
  getAssessmentMatrix,
  saveAssessmentBatch,
} from '../../api/assessments';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import AssessmentMatrix from './AssessmentMatrix';

function validateCellValue(rawValue, criterion) {
  if (rawValue === '' || rawValue === null || rawValue === undefined) {
    return null; // Empty allowed (stored as null)
  }

  const str = String(rawValue).trim();
  if (str === '') return null;

  const num = Number(str);
  if (isNaN(num) || !isFinite(num)) {
    return 'Harus berupa angka valid.';
  }

  if (criterion.integer_only && !Number.isInteger(num)) {
    return 'Harus berupa bilangan bulat.';
  }

  if (
    criterion.code === 'C1' &&
    str.includes('.') &&
    str.split('.')[1].length > 2
  ) {
    return 'Maksimal 2 angka desimal.';
  }

  if (
    criterion.min_value !== null &&
    criterion.min_value !== undefined &&
    num < Number(criterion.min_value)
  ) {
    return `Minimal ${Number(criterion.min_value)}.`;
  }

  if (
    criterion.max_value !== null &&
    criterion.max_value !== undefined &&
    num > Number(criterion.max_value)
  ) {
    return `Maksimal ${Number(criterion.max_value)}.`;
  }

  return null;
}

export default function AssessmentPage() {
  const { isAdmin } = useAuth();
  const { activePeriod, refreshPeriods } = usePeriod();
  const { addNotification } = useNotification();

  const [criteria, setCriteria] = useState([]);
  const [rows, setRows] = useState([]);
  const [revision, setRevision] = useState(0);
  const [periodStatus, setPeriodStatus] = useState('draft');

  // Map of "appId:critId" -> string/number value
  const [valuesMap, setValuesMap] = useState({});
  const [errorsMap, setErrorsMap] = useState({});
  const [dirtyCells, setDirtyCells] = useState({});

  // Save state: 'idle' | 'unsaved' | 'saving' | 'saved' | 'error'
  const [saveState, setSaveState] = useState('idle');
  const [conflictError, setConflictError] = useState('');
  const [loading, setLoading] = useState(true);

  const debounceTimer = useRef(null);

  const loadMatrix = useCallback(async () => {
    if (!activePeriod?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setConflictError('');
    try {
      const { data } = await getAssessmentMatrix(activePeriod.id);
      const critList = data.criteria || [];
      const rowList = data.rows || [];

      setCriteria(critList);
      setRows(rowList);
      setRevision(data.period?.revision ?? 0);
      setPeriodStatus(data.period?.status ?? 'draft');

      const nextValues = {};
      rowList.forEach((row) => {
        critList.forEach((c) => {
          const val = row.scores?.[c.id];
          nextValues[`${row.application_id}:${c.id}`] =
            val !== null && val !== undefined ? String(val) : '';
        });
      });
      setValuesMap(nextValues);
      setErrorsMap({});
      setDirtyCells({});
      setSaveState('idle');
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memuat matriks penilaian.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [activePeriod?.id, addNotification]);

  useEffect(() => {
    loadMatrix();
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [loadMatrix]);

  const flushChanges = useCallback(
    async (cellsToSave, currentValues, currentErrors, currentRevision) => {
      const keys = Object.keys(cellsToSave);
      if (keys.length === 0) return;

      // Filter only cells that currently have NO client validation error
      const validKeys = keys.filter((k) => !currentErrors[k]);
      if (validKeys.length === 0) {
        setSaveState('error');
        return;
      }

      const payload = {
        revision: currentRevision,
        assessments: validKeys.map((k) => {
          const [appId, critId] = k.split(':').map(Number);
          const raw = currentValues[k];
          const numVal =
            raw === '' || raw === null || raw === undefined
              ? null
              : Number(raw);
          return {
            application_id: appId,
            criterion_id: critId,
            value: numVal,
          };
        }),
      };

      setSaveState('saving');
      setConflictError('');

      try {
        const { data } = await saveAssessmentBatch(activePeriod.id, payload);
        setRevision(data.revision);

        // Clear only saved keys from dirtyCells
        setDirtyCells((prev) => {
          const next = { ...prev };
          validKeys.forEach((k) => delete next[k]);
          return next;
        });

        // Update updated_by preview in rows
        if (data.updated_by) {
          const touchedApps = new Set(
            validKeys.map((k) => Number(k.split(':')[0]))
          );
          setRows((prev) =>
            prev.map((r) =>
              touchedApps.has(r.application_id)
                ? {
                    ...r,
                    last_updated_by: data.updated_by,
                    last_updated_at: new Date().toISOString(),
                  }
                : r
            )
          );
        }

        const hasRemainingErrors = Object.values(currentErrors).some(Boolean);
        setSaveState(hasRemainingErrors ? 'error' : 'saved');
        await refreshPeriods(activePeriod.id);
      } catch (err) {
        setSaveState('error');
        if (err.response?.status === 409) {
          setConflictError(
            err.response?.data?.message ||
              'Data penilaian telah berubah oleh pengguna lain.'
          );
        } else {
          addNotification(
            err.response?.data?.message || 'Gagal menyimpan penilaian.',
            'error'
          );
        }
      }
    },
    [activePeriod?.id, addNotification, refreshPeriods]
  );

  const handleCellChange = (appId, criterion, newVal) => {
    const key = `${appId}:${criterion.id}`;
    const errMsg = validateCellValue(newVal, criterion);

    const nextValues = { ...valuesMap, [key]: newVal };
    const nextErrors = { ...errorsMap, [key]: errMsg };
    const nextDirty = { ...dirtyCells, [key]: true };

    setValuesMap(nextValues);
    setErrorsMap(nextErrors);
    setDirtyCells(nextDirty);
    setSaveState(errMsg ? 'error' : 'unsaved');

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      flushChanges(nextDirty, nextValues, nextErrors, revision);
    }, 900);
  };

  if (!activePeriod) {
    return (
      <div className="bg-white rounded-xl border border-[var(--border)]">
        <EmptyState
          icon={ClipboardList}
          title="Belum ada data penilaian"
          description="Tambahkan data mahasiswa terlebih dahulu melalui halaman Data Mahasiswa."
        />
      </div>
    );
  }

  if (loading) return <LoadingSpinner />;

  const readOnly = periodStatus === 'finalized';

  // Detect any cost criterion with value === 0
  const costCriteria = criteria.filter((c) => c.type === 'cost');
  const zeroIncomeStudents = [];
  rows.forEach((row) => {
    costCriteria.forEach((c) => {
      const val = valuesMap[`${row.application_id}:${c.id}`];
      if (val !== '' && val !== null && val !== undefined && Number(val) === 0) {
        zeroIncomeStudents.push(`${row.student.name} (${c.name})`);
      }
    });
  });

  const hasInvalidCells = Object.values(errorsMap).some(Boolean);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Penilaian
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Autosave status indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[var(--border)] text-xs font-medium">
            {saveState === 'saving' && (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                <span className="text-blue-700">Menyimpan...</span>
              </>
            )}
            {saveState === 'unsaved' && (
              <>
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-amber-700">Belum tersimpan</span>
              </>
            )}
            {saveState === 'saved' && (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span className="text-[var(--primary)]">Tersimpan</span>
              </>
            )}
            {saveState === 'error' && (
              <>
                <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                <span className="text-red-700">
                  {hasInvalidCells ? 'Periksa input tidak valid' : 'Gagal menyimpan'}
                </span>
              </>
            )}
            {saveState === 'idle' && (
              <span className="text-gray-500">Siap dinilai</span>
            )}
          </div>

          <Button variant="secondary" size="sm" onClick={loadMatrix}>
            <RefreshCw className="w-3.5 h-3.5" />
            Muat Ulang
          </Button>

          <Link to="/hasil">
            <Button size="sm">
              Hasil Seleksi
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Banners */}
      {conflictError && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Konflik Versi Data (HTTP 409)</p>
              <p className="text-xs mt-0.5">{conflictError}</p>
            </div>
          </div>
          <Button variant="danger" size="sm" onClick={loadMatrix}>
            Muat Data Terbaru
          </Button>
        </div>
      )}

      {zeroIncomeStudents.length > 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--card-yellow)] border border-amber-200 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Terdeteksi nilai nol pada kriteria bertipe Cost
            </p>
            <p className="text-xs mt-0.5">
              Peserta terdampak: {zeroIncomeStudents.join(', ')}. Nilai nol tetap
              dapat dicatat sebagai kondisi data, namun perhitungan peringkat akan
              diblokir sampai aturan pengolahan penghasilan nol ditentukan atau
              nilai diperbarui.
            </p>
          </div>
        </div>
      )}

      {/* Matrix or Empty State */}
      {rows.length === 0 ? (
        <div className="bg-white rounded-xl border border-[var(--border)]">
          <EmptyState
            icon={ClipboardList}
            title="Belum ada mahasiswa"
            description="Tambahkan data mahasiswa terlebih dahulu agar dapat langsung dinilai di sini."
          />
          <div className="pb-10 text-center">
            <Link
              to="/mahasiswa"
              className="text-sm font-medium text-[var(--primary)] hover:underline"
            >
              Menuju ke Data Mahasiswa &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <AssessmentMatrix
          rows={rows}
          criteria={criteria}
          valuesMap={valuesMap}
          errorsMap={errorsMap}
          readOnly={readOnly}
          onCellChange={handleCellChange}
        />
      )}
    </div>
  );
}

