import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Settings,
  ClipboardList,
  Award,
  UserCog,
  ChevronLeft,
  ChevronRight,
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

export default function Sidebar({ collapsed, onToggle }) {
  const { isAdmin } = useAuth();
  const location = useLocation();

  const filteredMenu = menuItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  return (
    <aside
      className={`hidden lg:flex print:hidden flex-col bg-[var(--sidebar-bg)] text-white transition-sidebar h-screen sticky top-0 z-30
        ${collapsed ? 'w-16' : 'w-60'}`}
    >
      {/* Logo */}
      <div className={`flex items-center h-16 px-4 border-b border-white/10 ${collapsed ? 'justify-center' : 'gap-2'}`}>
        <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-[var(--sidebar-bg)] font-bold text-sm">
          b.
        </div>
        {!collapsed && (
          <span className="text-lg font-semibold tracking-tight">beasiswa</span>
        )}
      </div>

      {/* Workspace */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-white/10">
          <p className="text-[10px] uppercase tracking-wider text-white/50 mb-0.5">
            Workspace
          </p>
          <p className="text-sm font-medium text-white/90">Kelompok 1</p>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {filteredMenu.map((item) => (
          <SidebarLink
            key={item.to}
            to={item.to}
            icon={item.icon}
            label={item.label}
            collapsed={collapsed}
            active={
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to)
            }
          />
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-10 border-t border-white/10 text-white/50 hover:text-white hover:bg-white/5 transition-colors"
        aria-label={collapsed ? 'Perluas sidebar' : 'Kecilkan sidebar'}
      >
        {collapsed ? (
          <ChevronRight className="w-4 h-4" />
        ) : (
          <ChevronLeft className="w-4 h-4" />
        )}
      </button>
    </aside>
  );
}
