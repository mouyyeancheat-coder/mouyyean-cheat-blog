import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { getPublishedPosts } from '../lib/api';
import Pagination from '../components/Pagination';
import PostCard from '../components/PostCard';

const PAGE_SIZE = 8;

export default function CategoryPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [state, setState] = useState({
    category: null,
    posts: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: '',
  });

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: '' }));

    getPublishedPosts({ page, pageSize: PAGE_SIZE, categorySlug: slug })
      .then((res) => {
        if (!active) return;
        setState({
          category: res.category,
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
          category: null,
          posts: [],
          total: 0,
          totalPages: 1,
          loading: false,
          error: err.message || 'Unable to load category.',
        });
      });

    return () => {
      active = false;
    };
  }, [slug, page]);

  const handlePageChange = (nextPage) => {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium text-pink-700 dark:text-pink-300">
          Category
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {state.category?.name || slug}
        </h1>
        {state.category?.description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {state.category.description}
          </p>
        ) : null}
        {!state.loading ? (
          <p className="mt-2 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {state.total} {state.total === 1 ? 'article' : 'articles'}
          </p>
        ) : null}
      </header>

      {state.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {state.error}
        </div>
      ) : state.loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading articles...</p>
      ) : state.posts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-8 text-center dark:border-slate-800 dark:bg-[#121826]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No published articles in this category yet.
          </p>
          <Link
            to="/"
            className="mt-4 inline-block text-sm font-medium text-pink-700 hover:underline dark:text-pink-300"
          >
            Back to all articles
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {state.posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={state.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}
