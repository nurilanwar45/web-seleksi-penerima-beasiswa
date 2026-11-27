import { Link } from 'react-router-dom';
import { Users, Settings, Award, ChevronRight } from 'lucide-react';

const steps = [
  { to: '/mahasiswa', icon: Users, label: '1. Data Mahasiswa' },
  { to: '/kriteria', icon: Settings, label: '2. Kriteria & Bobot' },
  { to: '/hasil', icon: Award, label: '3. Hasil Seleksi SAW' },
];

export default function WorkflowGuide() {
  return (
    <div className="flex flex-wrap items-center gap-2 bg-white rounded-xl border border-[var(--border)] px-4 py-3 animate-enter-delay-1">
      <span className="text-xs font-semibold text-gray-500 mr-1">Alur:</span>
      {steps.map((step, idx) => {
        const Icon = step.icon;
        return (
          <div key={step.to} className="flex items-center gap-2">
            <Link
              to={step.to}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-[var(--card-green)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--primary)] transition-colors"
            >
              <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>{step.label}</span>
            </Link>
            {idx < steps.length - 1 && (
              <ChevronRight className="w-3.5 h-3.5 text-gray-300 hidden sm:inline" />
            )}
          </div>
        );
      })}
    </div>
  );
}
