import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';
import MobileDrawer from './MobileDrawer';
import Notification from '../ui/Notification';

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  return (
    <div className="flex min-h-screen bg-[#E4EDF2] print:block print:bg-white">
      <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      <MobileDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onMenuClick={() => setMobileDrawerOpen(true)} />
        <main className="flex-1 p-4 lg:p-6 bg-gradient-to-br from-[#EAF1F5] via-[#E3ECF1] to-[#DCE7EE] print:p-0 print:bg-none print:bg-white">
          <Outlet />
        </main>
        <Footer />
      </div>

      <Notification />
    </div>
  );
}
