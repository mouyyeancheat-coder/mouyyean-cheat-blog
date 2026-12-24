import { Link } from 'react-router-dom';
import { useSite } from '../lib/SiteContext';

export default function Footer() {
  const { settings } = useSite();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-pink-100 bg-pink-50/40 dark:border-slate-800 dark:bg-[#0d1320]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {settings?.site_title || 'Mouyyean Cheat'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {settings?.tagline ||
              'Notes on web development, coding, and practical engineering work.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
          <Link to="/" className="whitespace-nowrap hover:text-pink-700 dark:hover:text-pink-300">
            Home
          </Link>
          <Link to="/cv" className="whitespace-nowrap hover:text-pink-700 dark:hover:text-pink-300">
            CV
          </Link>
          <Link to="/about" className="whitespace-nowrap hover:text-pink-700 dark:hover:text-pink-300">
            About
          </Link>
          <Link to="/contact" className="whitespace-nowrap hover:text-pink-700 dark:hover:text-pink-300">
            Contact
          </Link>
          <Link to="/admin" className="whitespace-nowrap hover:text-pink-700 dark:hover:text-pink-300">
            Admin
          </Link>
        </div>
      </div>

      <div className="border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="mx-auto max-w-6xl px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8 dark:text-slate-400">
          © {year} {settings?.site_title || 'Mouyyean Cheat'}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
