import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Trash2, X } from 'lucide-react';
import {
  approveComment,
  deleteComment,
  formatDate,
  getAdminComments,
} from '../../lib/api';

export default function CommentsAdminPage() {
  const [filter, setFilter] = useState('pending');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    getAdminComments(filter)
      .then((rows) => {
        setComments(rows);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApprove = async (id, nextApproved) => {
    try {
      await approveComment(id, nextApproved);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteComment(id);
      setConfirmDeleteId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Comments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Approve visitor comments before they become visible on articles.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {['pending', 'approved', 'all'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500">Loading comments...</p>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#121826]">
          No {filter === 'all' ? '' : filter} comments found.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121826]">
          {comments.map((comment) => (
            <div key={comment.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {comment.author_name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{comment.author_email}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(comment.created_at)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        comment.is_approved
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : 'font-medium text-amber-700 dark:text-amber-400'
                      }
                    >
                      {comment.is_approved ? 'Approved' : 'Pending'}
                    </span>
                  </div>

                  {comment.post ? (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      On:{' '}
                      <Link
                        to={`/post/${comment.post.slug}`}
                        className="text-pink-700 hover:underline dark:text-pink-300"
                      >
                        {comment.post.title}
                      </Link>
                    </p>
                  ) : null}

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {comment.content}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {comment.is_approved ? (
                    <button
                      type="button"
                      onClick={() => handleApprove(comment.id, false)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <X className="h-3.5 w-3.5" />
                      Unapprove
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApprove(comment.id, true)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}

                  {confirmDeleteId === comment.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(comment.id)}
                        className="h-8 rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="h-8 px-2 text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(comment.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      title="Delete comment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
