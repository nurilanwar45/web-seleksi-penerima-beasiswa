import { Link } from 'react-router-dom';
import { User, ArrowRight } from 'lucide-react';

export default function StudentPreview({ students = [] }) {
  if (!students.length) return null;

  return (
    <div className="bg-white rounded-xl border border-[var(--border)] p-5 animate-enter-delay-2">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          Peserta Terdaftar
        </h3>
        <Link
          to="/mahasiswa"
          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] hover:underline"
        >
          Lihat semua
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {students.slice(0, 4).map((student, idx) => (
          <div
            key={student.id || idx}
            className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 hover:bg-gray-100/80 transition-colors"
          >
            <div className="w-9 h-9 rounded-full bg-[var(--primary)]/10 flex items-center justify-center flex-shrink-0">
              <User className="w-4 h-4 text-[var(--primary)]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                {student.name}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {student.nim} &middot; {student.program}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
