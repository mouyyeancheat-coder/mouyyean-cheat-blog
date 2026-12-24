import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPublishedPosts } from '../lib/api';
import { useSite } from '../lib/SiteContext';
import Pagination from '../components/Pagination';
import PostCard from '../components/PostCard';

const PAGE_SIZE = 8;
const HERO_IMAGE = '/src/assets/images/blog_hero_desk_1798095854176.jpg';

export default function HomePage() {
  const { settings } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [state, setState] = useState({
    posts: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: '',
  });

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: '' }));

    getPublishedPosts({ page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (!active) return;
        setState({
          posts: res.posts,
          total: res.total,
          totalPages: res.totalPages,
          loading: false,
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          posts: [],
          total: 0,
          totalPages: 1,
          loading: false,
          error: err.message || 'Unable to load articles.',
        });
      });

    return () => {
      active = false;
    };
  }, [page]);

  const handlePageChange = (nextPage) => {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredPost =
    page === 1
      ? state.posts.find((p) => p.is_featured) || state.posts[0] || null
      : null;

  const listPosts = featuredPost
    ? state.posts.filter((p) => p.id !== featuredPost.id)
    : state.posts;

  return (
    <div className="space-y-12">
      {page === 1 ? (
        <section className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-12 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] dark:border-slate-800">
          <div className="flex flex-col justify-center">
            <h1 className="text-balance font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Practical writing on web development and real engineering work.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {settings?.tagline ||
                'Articles about React, databases, Cloudflare Workers, debugging production issues, and lessons from day-to-day software work.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="#articles"
                className="inline-flex h-10 items-center rounded-lg bg-pink-600 px-5 text-sm font-medium text-white transition-colors hover:bg-pink-700"
              >
                Browse articles
              </a>
              <Link
                to="/cv"
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                View CV
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
            <img
              src={HERO_IMAGE}
              alt="Minimal software engineer workspace desk by a window"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] h-full w-full object-cover"
            />
          </div>
        </section>
      ) : null}

      <section id="articles" aria-label="Latest articles">
        <div className="mb-8 flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {page === 1 ? 'Latest Articles' : `Articles — Page ${page}`}
          </h2>
          {!state.loading && state.total > 0 ? (
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {state.total} published
            </span>
          ) : null}
        </div>

        {state.error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {state.error}
          </div>
        ) : state.loading ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-3 border-b border-slate-200 pb-8 dark:border-slate-800">
                <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-6 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : state.posts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-10 text-center dark:border-slate-800 dark:bg-[#121826]">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              No published articles yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Once your Supabase schema is set up and you publish a post from the admin dashboard, it will appear here automatically.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/admin"
                className="inline-flex h-10 items-center rounded-lg bg-pink-600 px-5 text-sm font-medium text-white transition-colors hover:bg-pink-700"
              >
                Open admin dashboard
              </Link>
              <Link
                to="/about"
                className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                About the author
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {featuredPost ? <PostCard post={featuredPost} featured /> : null}

            {listPosts.length > 0 ? (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                {listPosts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            ) : null}

            <Pagination
              page={page}
              totalPages={state.totalPages}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </section>
    </div>
  );
}
