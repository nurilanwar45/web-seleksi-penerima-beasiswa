import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Plus, Download, Users } from 'lucide-react';
import {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent,
  exportStudentsCsv,
} from '../../api/students';
import { getAssessmentMatrix } from '../../api/assessments';
import { useAuth } from '../../hooks/useAuth';
import { usePeriod } from '../../hooks/usePeriod';
import { useDebounce } from '../../hooks/useDebounce';
import { useNotification } from '../../hooks/useNotification';
import { downloadCsv } from '../../utils/csv';
import Button from '../ui/Button';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import Pagination from '../ui/Pagination';
import ConfirmDialog from '../ui/ConfirmDialog';
import StudentTable from './StudentTable';
import StudentModal from './StudentModal';

export default function StudentsPage() {
  const { isAdmin } = useAuth();
  const { activePeriod, refreshPeriods } = usePeriod();
  const { addNotification } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();

  const [students, setStudents] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Period assessment summary map for columns (IPK, Penghasilan, Kelengkapan)
  const [assessmentMap, setAssessmentMap] = useState({});
  const [criteriaCount, setCriteriaCount] = useState(0);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Open add modal if navigated via ?action=add
  useEffect(() => {
    if (searchParams.get('action') === 'add' && isAdmin) {
      setEditingStudent(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, isAdmin]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getStudents({
        page,
        per_page: 15,
        search: debouncedSearch || undefined,
      });
      setStudents(data.data || []);
      setMeta(data.meta || { current_page: 1, last_page: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal memuat data mahasiswa.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  const fetchPeriodAssessments = useCallback(async () => {
    if (!activePeriod?.id) {
      setAssessmentMap({});
      setCriteriaCount(0);
      return;
    }
    try {
      const { data } = await getAssessmentMatrix(activePeriod.id);
      const criteria = data.criteria || [];
      setCriteriaCount(criteria.length);

      const ipkCrit = criteria.find((c) => c.code === 'C1');
      const incomeCrit = criteria.find((c) => c.code === 'C2');

      const map = {};
      (data.rows || []).forEach((row) => {
        const scores = row.scores || {};
        const filledCount = criteria.filter(
          (c) => scores[c.id] !== null && scores[c.id] !== undefined
        ).length;
        map[row.student.id] = {
          applicationId: row.application_id,
          ipk: ipkCrit ? scores[ipkCrit.id] : null,
          income: incomeCrit ? scores[incomeCrit.id] : null,
          filledCount,
        };
      });
      setAssessmentMap(map);
    } catch {
      setAssessmentMap({});
    }
  }, [activePeriod?.id]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    fetchPeriodAssessments();
  }, [fetchPeriodAssessments]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const handleSaveStudent = async (payload) => {
    setSaving(true);
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, payload);
        addNotification('Identitas mahasiswa berhasil diperbarui.');
      } else {
        await createStudent(payload);
        addNotification('Mahasiswa baru berhasil ditambahkan dan siap dinilai.');
      }
      setModalOpen(false);
      setEditingStudent(null);
      await Promise.all([
        fetchStudents(),
        fetchPeriodAssessments(),
        activePeriod?.id ? refreshPeriods(activePeriod.id) : Promise.resolve(),
      ]);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget.id);
      addNotification(`Mahasiswa ${deleteTarget.name} berhasil dihapus.`);
      setDeleteTarget(null);
      await Promise.all([
        fetchStudents(),
        fetchPeriodAssessments(),
        activePeriod?.id ? refreshPeriods(activePeriod.id) : Promise.resolve(),
      ]);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menghapus mahasiswa.',
        'error'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const { data } = await exportStudentsCsv();
      downloadCsv(data, 'data-mahasiswa.csv');
      addNotification('File CSV data mahasiswa berhasil diunduh.');
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal mengekspor CSV.',
        'error'
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Data Mahasiswa
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="w-4 h-4" />
            Ekspor CSV
          </Button>
          {isAdmin && (
            <Button
              onClick={() => {
                setEditingStudent(null);
                setModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              Tambah Mahasiswa
            </Button>
          )}
        </div>
      </div>

      {/* Search & Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[var(--border)]">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIM, atau program studi..."
            aria-label="Cari mahasiswa"
            className="w-full pl-9 pr-3 py-2 text-sm border border-[var(--border)] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>
        <p className="text-xs text-gray-500">
          Total terdaftar: <span className="font-semibold text-[var(--text-primary)]">{meta.total}</span> mahasiswa
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <LoadingSpinner />
      ) : students.length === 0 ? (
        <div className="bg-white rounded-xl border border-[var(--border)]">
          <EmptyState
            icon={Users}
            title={
              debouncedSearch
                ? 'Mahasiswa tidak ditemukan'
                : 'Belum ada data mahasiswa'
            }
            description={
              debouncedSearch
                ? 'Coba kata kunci pencarian lain berdasarkan nama, NIM, atau program studi.'
                : 'Tambahkan data mahasiswa terlebih dahulu untuk memulai simulasi seleksi.'
            }
            actionLabel={
              !debouncedSearch && isAdmin ? 'Tambah Mahasiswa' : undefined
            }
            onAction={
              !debouncedSearch && isAdmin
                ? () => {
                    setEditingStudent(null);
                    setModalOpen(true);
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <>
          <StudentTable
            students={students}
            assessmentMap={assessmentMap}
            criteriaCount={criteriaCount}
            isAdmin={isAdmin}
            onEdit={(student) => {
              setEditingStudent(student);
              setModalOpen(true);
            }}
            onDelete={(student) => setDeleteTarget(student)}
          />

          <Pagination
            currentPage={meta.current_page}
            totalPages={meta.last_page}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Modal Add / Edit */}
      <StudentModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingStudent(null);
        }}
        onSubmit={handleSaveStudent}
        student={editingStudent}
        loading={saving}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Mahasiswa"
        message={`Apakah Anda yakin ingin menghapus data mahasiswa "${deleteTarget?.name}" (${deleteTarget?.nim})? Mahasiswa yang terdaftar pada periode aktif atau final tidak dapat dihapus.`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  );
}

