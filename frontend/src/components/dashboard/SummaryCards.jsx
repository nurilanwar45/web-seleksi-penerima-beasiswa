import { Users, ListChecks, FileCheck, Scale } from 'lucide-react';
import TiltCard from '../ui/TiltCard';

const cards = [
  {
    key: 'total_students',
    label: 'Total Mahasiswa',
    icon: Users,
    accentBorder: 'border-t-[var(--primary)]',
    iconColor: 'text-[var(--primary)]',
    iconBg: 'bg-[var(--card-green)]',
  },
  {
    key: 'total_criteria',
    label: 'Jumlah Kriteria',
    icon: ListChecks,
    accentBorder: 'border-t-[var(--sidebar-bg)]',
    iconColor: 'text-[var(--sidebar-bg)]',
    iconBg: 'bg-slate-100',
  },
  {
    key: 'students_complete',
    label: 'Nilai Lengkap',
    icon: FileCheck,
    accentBorder: 'border-t-[var(--accent)]',
    iconColor: 'text-amber-700',
    iconBg: 'bg-[var(--card-yellow)]',
  },
  {
    key: 'total_weight',
    label: 'Total Bobot',
    icon: Scale,
    accentBorder: 'border-t-[#24594F]',
    iconColor: 'text-[#24594F]',
    iconBg: 'bg-slate-100',
    isPercentage: true,
  },
];

export default function SummaryCards({ data = {} }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const value = data[card.key] ?? 0;
        const Icon = card.icon;
        return (
          <TiltCard
            key={card.key}
            maxTilt={4}
            className={`bg-white rounded-xl p-4 border border-[var(--border)] border-t-[3px] ${card.accentBorder} shadow-2xs animate-enter`}
          >
            <div
              className="flex items-start justify-between"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1.5">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                  {card.isPercentage ? `${value}%` : value}
                </p>
              </div>
              <div className={`p-2 rounded-lg ${card.iconBg}`}>
                <Icon className={`w-4 h-4 ${card.iconColor}`} />
              </div>
            </div>
          </TiltCard>
        );
      })}
    </div>
  );
}
