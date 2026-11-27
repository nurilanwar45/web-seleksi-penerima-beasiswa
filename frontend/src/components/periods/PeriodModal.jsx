import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { isRequired } from '../../utils/validators';

export default function PeriodModal({
  open,
  onClose,
  onSubmit,
  period = null,
  existingPeriods = [],
  loading = false,
}) {
  const isEditing = !!period;
  const [name, setName] = useState('');
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [method, setMethod] = useState('');
  const [quota, setQuota] = useState('1');
  const [copyFromId, setCopyFromId] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setName(period?.name || '');
      setAcademicYear(period?.academic_year || '2026/2027');
      setMethod(period?.method || 'SAW');
      setQuota(String(period?.quota || 1));
      setCopyFromId('');
      setErrors({});
    }
  }, [open, period]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!isRequired(name)) {
      nextErrors.name = 'Nama periode wajib diisi.';
    }
    if (!isRequired(academicYear)) {
      nextErrors.academic_year = 'Tahun akademik wajib diisi.';
    }
    const parsedQuota = Number(quota);
    if (!Number.isInteger(parsedQuota) || parsedQuota < 1) {
      nextErrors.quota = 'Kuota penerima harus bilangan bulat minimal 1.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: name.trim(),
      academic_year: academicYear.trim(),
      method: method || null,
      quota: parsedQuota,
    };

    if (!isEditing && copyFromId) {
      payload.copy_from_period_id = Number(copyFromId);
    }

    try {
      await onSubmit(payload);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors) {
        const mapped = {};
        Object.entries(apiErrors).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setErrors(mapped);
      } else {
        setErrors({
          form: err.response?.data?.message || 'Gagal menyimpan periode seleksi.',
        });
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Periode Seleksi' : 'Buat Periode Seleksi Baru'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button type="submit" form="period-form" loading={loading}>
            {isEditing ? 'Simpan Perubahan' : 'Buat Periode'}
          </Button>
        </>
      }
    >
      <form id="period-form" onSubmit={handleSubmit} className="space-y-4">
        {errors.form && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errors.form}
          </div>
        )}

        <Input
          label="Nama Periode"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Beasiswa Prestasi Semester Genap"
          error={errors.name}
          required
        />

        <Input
          label="Tahun Akademik"
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
          placeholder="Contoh: 2026/2027"
          error={errors.academic_year}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Metode Perhitungan"
            value="SAW"
            disabled
          />

          <Input
            label="Kuota Penerima"
            type="number"
            min="1"
            step="1"
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            error={errors.quota}
            required
          />
        </div>

        {!isEditing && existingPeriods.length > 0 && (
          <Select
            label="Salin Konfigurasi Kriteria (Opsional)"
            value={copyFromId}
            onChange={(e) => setCopyFromId(e.target.value)}
          >
            <option value="">Gunakan kriteria usulan standar (C1–C6)</option>
            {existingPeriods.map((p) => (
              <option key={p.id} value={p.id}>
                Salin dari: {p.name} ({p.academic_year})
              </option>
            ))}
          </Select>
        )}
      </form>
    </Modal>
  );
}

