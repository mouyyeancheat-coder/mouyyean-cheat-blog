import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { formatDate, subscribeNewsletter } from '../lib/api';
import { useSite } from '../lib/SiteContext';
import AdSlot from './AdSlot';

export default function Sidebar() {
  const { categories, tags, recentPosts } = useSite();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const result = await subscribeNewsletter(email);
      setEmail('');
      setStatusMessage({
        type: 'success',
        text: result.alreadySubscribed
          ? 'You are already subscribed to updates.'
          : 'Thanks for subscribing to new articles.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Unable to subscribe right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="space-y-8">
      <section aria-label="Search articles">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Search
        </h2>
        <form onSubmit={handleSearch} className="mt-3 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search post title..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-800 dark:bg-[#121826] dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>
          <button
            type="submit"
            className="h-10 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 dark:bg-pink-600 dark:hover:bg-pink-700"
          >
            Go
          </button>
        </form>
      </section>

      <AdSlot slot="sidebar_top" />

      {categories.length > 0 ? (
        <section className="border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Categories
          </h2>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800/80">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/category/${cat.slug}`}
                  className="block py-2 text-sm text-slate-600 transition-colors hover:text-pink-700 dark:text-slate-300 dark:hover:text-pink-300"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {recentPosts.length > 0 ? (
        <section className="border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Recent Articles
          </h2>
          <ul className="mt-3 space-y-4">
            {recentPosts.map((post) => (
              <li key={post.id}>
                <Link
                  to={`/post/${post.slug}`}
                  className="group block"
                >
                  <p className="text-sm font-medium leading-snug text-slate-800 transition-colors group-hover:text-pink-700 dark:text-slate-100 dark:group-hover:text-pink-300">
                    {post.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatDate(post.published_at || post.created_at)}
                    {post.reading_time ? ` · ${post.reading_time} min read` : ''}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tags.length > 0 ? (
        <section className="border-t border-slate-200 pt-6 dark:border-slate-800">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Topics
          </h2>
          <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-sm">
            {tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/tag/${tag.slug}`}
                className="text-slate-600 underline-offset-4 transition-colors hover:text-pink-700 hover:underline dark:text-slate-300 dark:hover:text-pink-300"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-pink-100 bg-pink-50/50 p-5 dark:border-slate-800 dark:bg-[#121826]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Newsletter
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Get new technical notes delivered when they are published.
        </p>
        <form onSubmit={handleSubscribe} className="mt-4 space-y-2.5">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-label="Email address for newsletter"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-lg bg-pink-600 px-4 text-sm font-medium text-white transition-colors hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
          >
            {submitting ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
        {statusMessage ? (
          <p
            role="status"
            className={`mt-3 text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {statusMessage.text}
          </p>
        ) : null}
      </section>

      <AdSlot slot="sidebar_bottom" />
    </aside>
  );
}
