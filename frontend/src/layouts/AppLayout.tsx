import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Header from '../components/layout/Header';

/**
 * Layout for every logged-in page (Step 85).
 * Child routes render where <Outlet /> is. On small screens the sidebar becomes a drawer (Step 89).
 */
function AppLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="flex min-h-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 bg-slate-900 md:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {isMenuOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <aside className="w-64 bg-slate-900">
            <Sidebar onNavigate={() => setIsMenuOpen(false)} />
          </aside>
          <button
            type="button"
            aria-label="Close menu"
            className="flex-1 bg-black/40"
            onClick={() => setIsMenuOpen(false)}
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setIsMenuOpen(true)} />
        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
