import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getPublishedPosts } from '../lib/api';
import Pagination from '../components/Pagination';
import PostCard from '../components/PostCard';

const PAGE_SIZE = 8;

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [input, setInput] = useState(query);
  const [state, setState] = useState({
    posts: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: '',
  });

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: '' }));

    getPublishedPosts({ page, pageSize: PAGE_SIZE, search: query })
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
          error: err.message || 'Search failed.',
        });
      });

    return () => {
      active = false;
    };
  }, [query, page]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    const next = {};
    if (trimmed) next.q = trimmed;
    setSearchParams(next);
  };

  const handlePageChange = (nextPage) => {
    const next = {};
    if (query.trim()) next.q = query.trim();
    if (nextPage > 1) next.page = String(nextPage);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Search Articles
        </h1>
        <form onSubmit={handleSubmit} className="mt-4 flex max-w-xl gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search by article title..."
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="h-11 whitespace-nowrap shrink-0 rounded-lg bg-pink-600 px-5 text-sm font-medium text-white transition-colors hover:bg-pink-700"
          >
            Search
          </button>
        </form>
        {!state.loading ? (
          <p className="mt-3 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {query
              ? `${state.total} matching ${state.total === 1 ? 'result' : 'results'} for "${query}"`
              : `${state.total} published ${state.total === 1 ? 'article' : 'articles'}`}
          </p>
        ) : null}
      </header>

      {state.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {state.error}
        </div>
      ) : state.loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Searching...</p>
      ) : state.posts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-8 text-center dark:border-slate-800 dark:bg-[#121826]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No articles matched your search. Try a shorter keyword.
          </p>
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
