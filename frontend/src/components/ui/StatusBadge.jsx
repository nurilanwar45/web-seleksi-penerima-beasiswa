import Badge from './Badge';

const statusMap = {
  draft: { label: 'Draf', color: 'gray' },
  registration: { label: 'Pendaftaran', color: 'blue' },
  assessment: { label: 'Penilaian', color: 'yellow' },
  calculated: { label: 'Dihitung', color: 'purple' },
  finalized: { label: 'Final', color: 'green' },
  archived: { label: 'Arsip', color: 'gray' },
  // Recommendation statuses
  Direkomendasikan: { label: 'Direkomendasikan', color: 'green' },
  'Tidak direkomendasikan': { label: 'Tidak direkomendasikan', color: 'gray' },
  'Perlu tinjauan': { label: 'Perlu tinjauan', color: 'yellow' },
  // Result freshness statuses
  current: { label: 'Hasil Terkini', color: 'green' },
  stale: { label: 'Kedaluwarsa', color: 'yellow' },
  finalized_result: { label: 'Hasil Final', color: 'blue' },
};

export default function StatusBadge({ status, className = '' }) {
  const config = statusMap[status] || {
    label: status || '-',
    color: 'gray',
  };
  return (
    <Badge color={config.color} className={className}>
      {config.label}
    </Badge>
  );
}
