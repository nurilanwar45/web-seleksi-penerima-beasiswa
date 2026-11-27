import { useState } from 'react';
import { Download } from 'lucide-react';
import { exportResultsCsv } from '../../api/calculations';
import { downloadCsv } from '../../utils/csv';
import { useNotification } from '../../hooks/useNotification';
import Button from '../ui/Button';

export default function ExportButton({ periodId, disabled = false }) {
  const { addNotification } = useNotification();
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!periodId) return;
    setExporting(true);
    try {
      const { data } = await exportResultsCsv(periodId);
      downloadCsv(data, `hasil-seleksi-periode-${periodId}.csv`);
      addNotification('File CSV hasil seleksi berhasil diunduh.');
    } catch (err) {
      addNotification(
        err.response?.data?.message || 'Gagal mengekspor hasil ke CSV.',
        'error'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      variant="secondary"
      onClick={handleExport}
      disabled={disabled}
      loading={exporting}
    >
      <Download className="w-4 h-4" />
      Ekspor CSV
    </Button>
  );
}

