import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Settings, Users, ClipboardList } from 'lucide-react';
import { usePeriod } from '../../hooks/usePeriod';
import { useAuth } from '../../hooks/useAuth';
import { getDashboard } from '../../api/dashboard';
import SummaryCards from './SummaryCards';
import WeightChart from './WeightChart';
import WorkflowGuide from './WorkflowGuide';
import StudentPreview from './StudentPreview';
import HeroScene3D from './HeroScene3D';
import LoadingSpinner from '../ui/LoadingSpinner';
import Button from '../ui/Button';

export default function DashboardPage() {
  const { activePeriod } = usePeriod();
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    getDashboard(activePeriod?.id)
      .then(({ data: res }) => {
        if (!cancelled) setData(res.data || res);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activePeriod?.id]);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-5">
      {/* Banner with 3D interactive scene */}
      <div className="bg-[var(--banner)] rounded-2xl px-6 py-6 text-white relative overflow-hidden animate-enter">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-3 max-w-lg">
            <h1 className="text-2xl font-bold tracking-tight">
              Ringkasan seleksi
            </h1>

            <p className="text-sm text-white/85">
              Metode SAW &middot; Kuota {activePeriod?.quota ?? 5} penerima
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {isAdmin && (
                <Link to="/mahasiswa?action=add">
                  <Button
                    size="sm"
                    className="bg-[var(--accent)] !text-[var(--sidebar-bg)] hover:opacity-95 font-semibold"
                  >
                    <UserPlus className="w-4 h-4" />
                    Tambah mahasiswa
                  </Button>
                </Link>
              )}
              <Link
                to="/penilaian"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                Penilaian
              </Link>
              <Link
                to="/mahasiswa"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <Users className="w-3.5 h-3.5" />
                Data mahasiswa
              </Link>
              <Link
                to="/kriteria"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                Atur bobot
              </Link>
            </div>
          </div>

          <div className="hidden sm:flex items-center justify-center flex-shrink-0">
            <HeroScene3D />
          </div>
        </div>
      </div>

      {/* Summary Cards with 3D tilt */}
      <SummaryCards data={data?.summary} />

      {/* Compact Workflow Strip */}
      <WorkflowGuide />

      {/* Charts + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <WeightChart criteria={data?.criteria || []} />
        <StudentPreview students={data?.students || []} />
      </div>
    </div>
  );
}
