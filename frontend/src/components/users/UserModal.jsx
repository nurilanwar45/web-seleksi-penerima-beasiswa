import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { isRequired, isValidEmail, minLength } from '../../utils/validators';

export default function UserModal({
  open,
  onClose,
  onSubmit,
  user = null,
  loading = false,
}) {
  const isEditing = !!user;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setName(user?.name || '');
      setEmail(user?.email || '');
      setPassword('');
      setErrors({});
    }
  }, [open, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!isRequired(name)) {
      nextErrors.name = 'Nama wajib diisi.';
    }
    if (!isValidEmail(email)) {
      nextErrors.email = 'Format email tidak valid.';
    }
    if (!isEditing && !minLength(password, 8)) {
      nextErrors.password = 'Kata sandi minimal 8 karakter.';
    }
    if (isEditing && password && !minLength(password, 8)) {
      nextErrors.password = 'Kata sandi baru minimal 8 karakter.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: 'assessor',
    };
    if (password) {
      payload.password = password;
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
          form: err.response?.data?.message || 'Gagal menyimpan akun penilai.',
        });
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Akun Penilai' : 'Buat Akun Penilai Baru'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button type="submit" form="user-form" loading={loading}>
            {isEditing ? 'Simpan Perubahan' : 'Buat Akun Penilai'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit} className="space-y-4">
        {errors.form && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errors.form}
          </div>
        )}

        <Input
          label="Nama Lengkap"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Dosen Penilai 1"
          error={errors.name}
          required
        />

        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="penilai@kampus.ac.id"
          error={errors.email}
          required
        />

        <Input
          label={
            isEditing ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi'
          }
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={
            isEditing ? 'Kosongkan jika tidak ingin mengubah' : 'Minimal 8 karakter'
          }
          error={errors.password}
          required={!isEditing}
        />
      </form>
    </Modal>
  );
}

