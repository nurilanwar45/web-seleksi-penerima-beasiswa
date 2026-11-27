import { useEffect, useRef } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Settings,
  ClipboardList,
  Award,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import SidebarLink from './SidebarLink';

const menuItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/mahasiswa', label: 'Data Mahasiswa', icon: Users },
  { to: '/kriteria', label: 'Kriteria & Bobot', icon: Settings },
  { to: '/penilaian', label: 'Penilaian', icon: ClipboardList },
  { to: '/hasil', label: 'Hasil Seleksi', icon: Award },
  { to: '/pengguna', label: 'Kelola Pengguna', icon: UserCog, adminOnly: true },
];

export default function MobileDrawer({ open, onClose }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const drawerRef = useRef(null);

  const filteredMenu = menuItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  // Close on route change
  useEffect(() => {
    if (open) onClose();
  }, [location.pathname]);

  // Close on escape
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  // Lock body scroll
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      {/* Drawer */}
      <div
        ref={drawerRef}
        className="absolute top-0 left-0 w-64 h-full bg-[var(--sidebar-bg)] flex flex-col animate-slide-in-left"
      >
        {/* Logo + Close */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--sidebar-bg)] font-bold text-sm">
              b.
            </div>
            <span className="text-lg font-semibold text-white tracking-tight">
              beasiswa
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/60"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace */}
        <div className="px-4 py-3 border-b border-white/10">
          <p className="text-[10px] uppercase tracking-wider text-white/50 mb-0.5">
            Workspace
          </p>
          <p className="text-sm font-medium text-white/90">Kelompok 1</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {filteredMenu.map((item) => (
            <SidebarLink
              key={item.to}
              to={item.to}
              icon={item.icon}
              label={item.label}
              collapsed={false}
              active={
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to)
              }
            />
          ))}
        </nav>
      </div>
    </div>
  );
}
