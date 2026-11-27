import { useLocation, Link } from 'react-router-dom';
import { Menu, LogOut, User } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const breadcrumbMap = {
  '/': 'Dashboard',
  '/mahasiswa': 'Data Mahasiswa',
  '/kriteria': 'Kriteria & Bobot',
  '/penilaian': 'Penilaian',
  '/hasil': 'Hasil Seleksi',
  '/pengguna': 'Kelola Pengguna',
};

export default function Header({ onMenuClick }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const pathParts = location.pathname.split('/').filter(Boolean);
  const currentPath = '/' + (pathParts[0] || '');
  const pageTitle = breadcrumbMap[currentPath] || 'Halaman';

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Handled by context
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[var(--border)] h-16 print:hidden">
      <div className="flex items-center justify-between h-full px-4 lg:px-6 gap-3">
        {/* Left: Mobile menu + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600 flex-shrink-0"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <nav className="flex items-center gap-1.5 text-sm truncate" aria-label="Breadcrumb">
            <Link to="/" className="text-gray-400 hover:text-gray-600 hidden sm:inline">
              Ruang Seleksi
            </Link>
            <span className="text-gray-300 hidden sm:inline">/</span>
            <span className="font-semibold text-[var(--text-primary)] truncate">
              {pageTitle}
            </span>
          </nav>
        </div>

        {/* Right: User + Logout */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-medium text-[var(--text-primary)] leading-tight">
                {user?.name || 'Pengguna'}
              </p>
              <p className="text-xs text-gray-500">
                {user?.role === 'admin' ? 'Admin' : 'Penilai'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-red-600 transition-colors"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
