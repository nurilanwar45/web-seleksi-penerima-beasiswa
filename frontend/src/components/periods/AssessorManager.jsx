import { useState, useEffect, useCallback } from 'react';
import { UserPlus, UserMinus, ShieldCheck } from 'lucide-react';
import { getUsers } from '../../api/users';
import {
  getAssessors,
  assignAssessor,
  removeAssessor,
} from '../../api/periods';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';
import Select from '../ui/Select';

export default function AssessorManager({ period, isAdmin }) {
  const { addNotification } = useNotification();
  const [assigned, setAssigned] = useState([]);
  const [allAssessors, setAllAssessors] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!period?.id) return;
    setLoading(true);
    try {
      const resAssigned = await getAssessors(period.id);
      setAssigned(resAssigned.data?.data || []);

      if (isAdmin) {
        const resUsers = await getUsers();
        const assessorsOnly = (resUsers.data?.data || []).filter(
          (u) => u.role === 'assessor'
        );
        setAllAssessors(assessorsOnly);
      }
    } catch {
      setAssigned([]);
    } finally {
      setLoading(false);
    }
  }, [period?.id, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const availableAssessors = allAssessors.filter(
    (u) => !assigned.some((a) => a.id === u.id)
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setSubmitting(true);
    try {
      await assignAssessor(period.id, Number(selectedUserId));
      addNotification('Penilai berhasil ditugaskan ke periode ini.');
      setSelectedUserId('');
      await loadData();
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal menugaskan penilai.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (user) => {
    setSubmitting(true);
    try {
      await removeAssessor(period.id, user.id);
      addNotification(`Penugasan ${user.name} dicabut.`);
      await loadData();
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal mencabut penilai.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isLocked = period?.status === 'finalized';

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-[var(--primary)]" />
        <h3 className="text-base font-semibold text-[var(--text-primary)]">
          Penilai yang Ditugaskan
        </h3>
      </div>

      {isAdmin && !isLocked && (
        <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              aria-label="Pilih akun penilai"
            >
              <option value="">-- Pilih akun penilai untuk ditugaskan --</option>
              {availableAssessors.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </Select>
          </div>
          <Button
            type="submit"
            disabled={!selectedUserId}
            loading={submitting}
          >
            <UserPlus className="w-4 h-4" />
            Tugaskan
          </Button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Memuat daftar penilai...</p>
      ) : assigned.length === 0 ? (
        <p className="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
          Belum ada penilai yang ditugaskan pada periode ini.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border)]">
          {assigned.map((user) => (
            <li
              key={user.id}
              className="py-2.5 flex items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {user.name}
                </p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              {isAdmin && !isLocked && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemove(user)}
                  disabled={submitting}
                  className="text-red-600 hover:bg-red-50"
                >
                  <UserMinus className="w-4 h-4" />
                  Cabut
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

