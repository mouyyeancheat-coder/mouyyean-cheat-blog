import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboardStats } from '../../lib/api';

const STAT_CARDS = [
  { key: 'publishedPosts', label: 'Published Posts', to: '/admin/posts?status=published' },
  { key: 'draftPosts', label: 'Drafts', to: '/admin/posts?status=draft' },
  { key: 'pendingComments', label: 'Comments Waiting', to: '/admin/comments' },
  { key: 'activeAds', label: 'Active Ads', to: '/admin/ads' },
  { key: 'unreadMessages', label: 'Unread Messages', to: '/admin/messages' },
  { key: 'totalSubscribers', label: 'Subscribers', to: '/admin/messages?tab=subscribers' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load dashboard stats.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Overview of published content, pending moderation, and active campaigns.
          </p>
        </div>
        <Link
          to="/admin/posts/new"
          className="inline-flex h-10 items-center rounded-lg bg-pink-600 px-4 text-sm font-medium text-white transition-colors hover:bg-pink-700"
        >
          Write new post
        </Link>
      </header>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAT_CARDS.map((card) => (
          <Link
            key={card.key}
            to={card.to}
            className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-pink-300 dark:border-slate-800 dark:bg-[#121826] dark:hover:border-pink-400"
          >
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              {card.label}
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
              {loading ? '—' : stats?.[card.key] ?? 0}
            </p>
          </Link>
        ))}
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121826]">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Quick actions
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            to="/admin/posts/new"
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Create article
          </Link>
          <Link
            to="/admin/comments"
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Review comments
          </Link>
          <Link
            to="/admin/media"
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Upload media
          </Link>
          <Link
            to="/admin/ads"
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Manage ads
          </Link>
        </div>
      </section>
    </div>
  );
}
