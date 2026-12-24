import { Outlet } from 'react-router-dom';
import { isSupabaseConfigured } from '../lib/supabase';
import AdSlot from './AdSlot';
import Footer from './Footer';
import Header from './Header';
import Sidebar from './Sidebar';

export default function Layout({ showSidebar = true }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 transition-colors duration-200 dark:bg-[#0b0f17] dark:text-slate-100">
      <Header />

      {!isSupabaseConfigured ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          Connect Supabase by setting <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your environment to load live posts and enable admin features.
        </div>
      ) : null}

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <AdSlot slot="header" className="pt-6" />
      </div>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {showSidebar ? (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <Outlet />
            </div>
            <div className="min-w-0 lg:border-l lg:border-slate-200 lg:pl-8 dark:lg:border-slate-800">
              <Sidebar />
            </div>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <AdSlot slot="footer" className="pb-2" />
      </div>

      <Footer />
    </div>
  );
}
