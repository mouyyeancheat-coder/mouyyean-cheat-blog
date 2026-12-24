import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  deletePost,
  formatDate,
  getAdminPosts,
  setPostStatus,
} from '../../lib/api';
import Pagination from '../../components/Pagination';

export default function PostsAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || 'all';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [state, setState] = useState({
    posts: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadPosts = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    getAdminPosts({
      status: statusFilter,
      search: appliedSearch,
      page,
      pageSize: 15,
    })
      .then((res) => {
        setState({
          posts: res.posts,
          total: res.total,
          totalPages: res.totalPages,
          loading: false,
          error: '',
        });
      })
      .catch((err) => {
        setState({
          posts: [],
          total: 0,
          totalPages: 1,
          loading: false,
          error: err.message || 'Unable to load posts.',
        });
      });
  }, [statusFilter, appliedSearch, page]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleStatusChange = (nextStatus) => {
    const next = {};
    if (nextStatus !== 'all') next.status = nextStatus;
    setSearchParams(next);
  };

  const handlePageChange = (nextPage) => {
    const next = {};
    if (statusFilter !== 'all') next.status = statusFilter;
    if (nextPage > 1) next.page = String(nextPage);
    setSearchParams(next);
  };

  const handleTogglePublish = async (post) => {
    setBusyId(post.id);
    try {
      const nextStatus = post.status === 'published' ? 'draft' : 'published';
      await setPostStatus(post.id, nextStatus, post.published_at);
      loadPosts();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await deletePost(id);
      setConfirmDeleteId(null);
      loadPosts();
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Posts
          </h1>
          <p className="mt-1 text-sm tabular-nums text-slate-600 dark:text-slate-400">
            {state.total} total articles
          </p>
        </div>
        <Link
          to="/admin/posts/new"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-pink-600 px-4 text-sm font-medium text-white hover:bg-pink-700"
        >
          <Plus className="h-4 w-4" />
          New post
        </Link>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {['all', 'published', 'draft'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleStatusChange(key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === key
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(search.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by title..."
              className="h-9 w-56 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#121826] dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      {state.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {state.error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121826]">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Views</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading posts...
                </td>
              </tr>
            ) : state.posts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No posts found.
                </td>
              </tr>
            ) : (
              state.posts.map((post) => (
                <tr
                  key={post.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                >
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/posts/${post.id}`}
                      className="font-medium text-slate-900 hover:text-pink-700 dark:text-white dark:hover:text-pink-300"
                    >
                      {post.title}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      /{post.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {post.category?.name || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-semibold capitalize ${
                        post.status === 'published'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {post.views || 0}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatDate(post.updated_at || post.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => handleTogglePublish(post)}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {post.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      {post.status === 'published' ? (
                        <Link
                          to={`/post/${post.slug}`}
                          target="_blank"
                          title="View live post"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      ) : null}

                      <Link
                        to={`/admin/posts/${post.id}`}
                        title="Edit post"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-pink-700 dark:hover:bg-slate-800 dark:hover:text-pink-300"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>

                      {confirmDeleteId === post.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busyId === post.id}
                            onClick={() => handleDelete(post.id)}
                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md px-1.5 py-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          title="Delete post"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        totalPages={state.totalPages}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
