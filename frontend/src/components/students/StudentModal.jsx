import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { isRequired } from '../../utils/validators';

export default function StudentModal({
  open,
  onClose,
  onSubmit,
  student = null,
  loading = false,
}) {
  const isEditing = !!student;
  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [studyProgram, setStudyProgram] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setName(student?.name || '');
      setNim(student?.nim || '');
      setStudyProgram(student?.study_program || '');
      setErrors({});
    }
  }, [open, student]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!isRequired(name)) {
      nextErrors.name = 'Nama lengkap wajib diisi.';
    }
    if (!isRequired(nim)) {
      nextErrors.nim = 'NIM wajib diisi.';
    }
    if (!isRequired(studyProgram)) {
      nextErrors.study_program = 'Program studi wajib diisi.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        nim: nim.trim(),
        study_program: studyProgram.trim(),
      });
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (apiErrors) {
        const mapped = {};
        Object.entries(apiErrors).forEach(([key, msgs]) => {
          mapped[key] = Array.isArray(msgs) ? msgs[0] : msgs;
        });
        setErrors(mapped);
      } else {
        setErrors({
          form: err.response?.data?.message || 'Gagal menyimpan data mahasiswa.',
        });
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Identitas Mahasiswa' : 'Tambah Mahasiswa Baru'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button type="submit" form="student-form" loading={loading}>
            {isEditing ? 'Simpan Perubahan' : 'Tambah Mahasiswa'}
          </Button>
        </>
      }
    >
      <form id="student-form" onSubmit={handleSubmit} className="space-y-4">
        {errors.form && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {errors.form}
          </div>
        )}

        <Input
          label="Nama Lengkap"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Alya Putri"
          error={errors.name}
          required
        />

        <Input
          label="NIM"
          value={nim}
          onChange={(e) => setNim(e.target.value)}
          placeholder="Contoh: SIM-001"
          error={errors.nim}
          required
        />

        <Input
          label="Program Studi"
          value={studyProgram}
          onChange={(e) => setStudyProgram(e.target.value)}
          placeholder="Contoh: Informatika"
          error={errors.study_program}
          required
        />
      </form>
    </Modal>
  );
}

