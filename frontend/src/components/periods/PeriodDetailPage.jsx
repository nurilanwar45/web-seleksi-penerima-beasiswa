import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  UserPlus,
  Trash2,
  Play,
  RotateCcw,
  Lock,
} from 'lucide-react';
import {
  getPeriod,
  updatePeriod,
  transitionStatus,
} from '../../api/periods';
import {
  getApplications,
  addApplication,
  removeApplication,
} from '../../api/applications';
import { getStudents } from '../../api/students';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import Select from '../ui/Select';
import StatusBadge from '../ui/StatusBadge';
import LoadingSpinner from '../ui/LoadingSpinner';
import DataTable, { THead, TBody, Th, Td } from '../ui/DataTable';
import PeriodModal from './PeriodModal';
import AssessorManager from './AssessorManager';

export default function PeriodDetailPage() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { refreshPeriods } = usePeriod();
  const { addNotification } = useNotification();

  const [period, setPeriod] = useState(null);
  const [applications, setApplications] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const [periodRes, appsRes] = await Promise.all([
        getPeriod(id),
        getApplications(id),
      ]);
      setPeriod(periodRes.data?.data);
      setApplications(appsRes.data?.data || []);

      if (isAdmin) {
        const stuRes = await getStudents({ per_page: 100 });
        setAllStudents(stuRes.data?.data || []);
      }
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memuat detail periode.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, addNotification]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleUpdatePeriod = async (payload) => {
    setSaving(true);
    try {
      await updatePeriod(id, payload);
      addNotification('Pengaturan periode berhasil diperbarui.');
      setEditModalOpen(false);
      await Promise.all([loadDetail(), refreshPeriods(Number(id))]);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (nextStatus) => {
    setSaving(true);
    try {
      await transitionStatus(id, nextStatus);
      addNotification(
        nextStatus === 'assessment'
          ? 'Tahap penilaian dibuka.'
          : 'Periode dikembalikan ke status draf.'
      );
      await Promise.all([loadDetail(), refreshPeriods(Number(id))]);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal mengubah status periode.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddParticipant = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) return;
    setSaving(true);
    try {
      await addApplication(id, Number(selectedStudentId));
      addNotification('Mahasiswa berhasil ditambahkan sebagai peserta.');
      setSelectedStudentId('');
      await Promise.all([loadDetail(), refreshPeriods(Number(id))]);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menambahkan peserta.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveParticipant = async (app) => {
    setSaving(true);
    try {
      await removeApplication(id, app.id);
      addNotification(`Peserta ${app.student?.name} dihapus dari periode.`);
      await Promise.all([loadDetail(), refreshPeriods(Number(id))]);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menghapus peserta.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!period) return null;

  const isLocked = period.status === 'finalized';
  const enrolledIds = new Set(applications.map((a) => a.student_id));
  const availableStudents = allStudents.filter((s) => !enrolledIds.has(s.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/periode"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-[var(--primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Kembali ke Daftar Periode
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              {period.name}
            </h1>
            <StatusBadge status={period.status} />
          </div>
          <p className="text-sm text-gray-500">
            Tahun Akademik {period.academic_year} &middot; Metode:{' '}
            <strong>{period.method || 'Belum dipilih'}</strong> &middot; Kuota:{' '}
            <strong>{period.quota}</strong> &middot; Revisi #{period.revision}
          </p>
        </div>

        {isAdmin && !isLocked && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setEditModalOpen(true)}
            >
              <Edit2 className="w-4 h-4" />
              Edit Pengaturan
            </Button>
            {period.status === 'draft' && (
              <Button
                onClick={() => handleTransition('assessment')}
                loading={saving}
              >
                <Play className="w-4 h-4" />
                Buka Penilaian
              </Button>
            )}
            {period.status === 'assessment' && (
              <Button
                variant="secondary"
                onClick={() => handleTransition('draft')}
                loading={saving}
              >
                <RotateCcw className="w-4 h-4" />
                Kembali ke Draf
              </Button>
            )}
          </div>
        )}
      </div>

      {isLocked && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-[var(--card-green)] border border-green-200 text-sm text-green-900">
          <Lock className="w-5 h-5 text-[var(--primary)] flex-shrink-0" />
          <p>
            Periode seleksi ini sudah <strong>difinalisasi</strong>. Seluruh
            konfigurasi, daftar peserta, dan nilai telah dikunci secara permanen.
          </p>
        </div>
      )}

      {/* Participants section */}
      <div className="bg-white rounded-xl border border-[var(--border)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Peserta Terdaftar ({applications.length})
          </h2>
        </div>

        {isAdmin && !isLocked && (
          <form
            onSubmit={handleAddParticipant}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1">
              <Select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                aria-label="Pilih mahasiswa untuk didaftarkan"
              >
                <option value="">
                  -- Pilih mahasiswa dari master data --
                </option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nim} — {s.name} ({s.study_program})
                  </option>
                ))}
              </Select>
            </div>
            <Button
              type="submit"
              disabled={!selectedStudentId}
              loading={saving}
            >
              <UserPlus className="w-4 h-4" />
              Daftarkan Peserta
            </Button>
          </form>
        )}

        {applications.length === 0 ? (
          <p className="text-sm text-gray-500 bg-gray-50 p-4 rounded-lg">
            Belum ada peserta terdaftar pada periode seleksi ini.
          </p>
        ) : (
          <DataTable>
            <THead>
              <tr>
                <Th>NIM</Th>
                <Th>Nama Lengkap</Th>
                <Th>Program Studi</Th>
                {isAdmin && !isLocked && <Th className="text-right">Aksi</Th>}
              </tr>
            </THead>
            <TBody>
              {applications.map((app, idx) => (
                <tr
                  key={app.id}
                  className="even:bg-[#FAFCFD] hover:bg-[#F2F7FA] transition-colors"
                >
                  <Td>
                    <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-md bg-[#EDF2F5] text-[var(--sidebar-bg)]">
                      {app.student?.nim}
                    </span>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[var(--primary)]/12 text-[var(--primary)] flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {app.student?.name}
                      </span>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-xs px-2.5 py-1 rounded-md bg-white border border-[var(--border)] text-gray-700">
                      {app.student?.study_program}
                    </span>
                  </Td>
                  {isAdmin && !isLocked && (
                    <Td className="text-right">
                      <button
                        onClick={() => handleRemoveParticipant(app)}
                        disabled={saving}
                        className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        aria-label={`Hapus ${app.student?.name} dari periode`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </Td>
                  )}
                </tr>
              ))}
            </TBody>
          </DataTable>
        )}
      </div>

      {/* Assessors */}
      <AssessorManager period={period} isAdmin={isAdmin} />

      <PeriodModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdatePeriod}
        period={period}
        loading={saving}
      />
    </div>
  );
}

