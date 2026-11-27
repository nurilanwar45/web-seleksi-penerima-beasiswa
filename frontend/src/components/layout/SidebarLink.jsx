import { Link } from 'react-router-dom';

export default function SidebarLink({ to, icon: Icon, label, collapsed, active }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
        ${
          active
            ? 'bg-[var(--accent)] text-[var(--sidebar-bg)] font-semibold shadow-sm'
            : 'text-white/75 hover:text-white hover:bg-white/10'
        }
        ${collapsed ? 'justify-center' : ''}`}
      title={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}
