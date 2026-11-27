import { useState, useEffect, useCallback } from 'react';
import { UserCog, Plus, Edit2, Trash2 } from 'lucide-react';
import {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
} from '../../api/users';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import DataTable, { THead, TBody, Th, Td } from '../ui/DataTable';
import EmptyState from '../ui/EmptyState';
import LoadingSpinner from '../ui/LoadingSpinner';
import ConfirmDialog from '../ui/ConfirmDialog';
import UserModal from './UserModal';

export default function UsersPage() {
  const { addNotification } = useNotification();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getUsers();
      setUsers(data.data || []);
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal memuat daftar pengguna.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  }, [addNotification]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingUser) {
        await updateUser(editingUser.id, payload);
        addNotification('Akun penilai berhasil diperbarui.');
      } else {
        await createUser(payload);
        addNotification('Akun penilai baru berhasil dibuat.');
      }
      setModalOpen(false);
      setEditingUser(null);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      addNotification(`Akun ${deleteTarget.name} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menghapus pengguna.',
        'error'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Kelola Pengguna
        </h1>
        <Button
          onClick={() => {
            setEditingUser(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Tambah Akun Penilai
        </Button>
      </div>

      {users.length === 0 ? (
        <div className="bg-white rounded-xl border border-[var(--border)]">
          <EmptyState
            icon={UserCog}
            title="Belum ada pengguna"
            description="Tambahkan akun penilai untuk membantu input nilai pada periode seleksi."
          />
        </div>
      ) : (
        <DataTable>
          <THead>
            <tr>
              <Th>Nama</Th>
              <Th>Email</Th>
              <Th>Peran</Th>
              <Th className="text-right">Aksi</Th>
            </tr>
          </THead>
          <TBody>
            {users.map((u) => {
              const initials = u.name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || '')
                .join('');
              return (
                <tr
                  key={u.id}
                  className="bg-white even:bg-[#F7FAFC] hover:bg-[#EDF4F7] transition-colors"
                >
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#256C5E] text-white shadow-2xs flex items-center justify-center text-xs font-bold flex-shrink-0">
                        {initials}
                      </div>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {u.name}
                      </span>
                    </div>
                  </Td>
                  <Td className="text-gray-600 font-mono text-xs">{u.email}</Td>
                  <Td>
                    <Badge color={u.role === 'admin' ? 'yellow' : 'green'}>
                      {u.role === 'admin' ? 'Admin' : 'Penilai'}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1.5">
                      {u.role !== 'admin' ? (
                        <>
                          <button
                            onClick={() => {
                              setEditingUser(u);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-[var(--primary)] hover:bg-white border border-transparent hover:border-[var(--border)] transition-all"
                            aria-label={`Edit ${u.name}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            aria-label={`Hapus ${u.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-500">
                          Terkunci
                        </span>
                      )}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </TBody>
        </DataTable>
      )}

      <UserModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleSave}
        user={editingUser}
        loading={saving}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Hapus Akun Penilai"
        message={`Apakah Anda yakin ingin menghapus akun penilai "${deleteTarget?.name}" (${deleteTarget?.email})?`}
        confirmLabel="Hapus"
        loading={deleting}
      />
    </div>
  );
}

