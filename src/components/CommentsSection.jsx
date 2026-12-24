import { useEffect, useMemo, useState } from 'react';
import { createComment, formatDate, getApprovedComments } from '../lib/api';

function buildCommentTree(comments) {
  const byParent = new Map();
  for (const comment of comments) {
    const key = comment.parent_id || 'root';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(comment);
  }
  return byParent;
}

function CommentNode({ comment, byParent, onReply, depth = 0 }) {
  const children = byParent.get(comment.id) || [];

  return (
    <div className={depth > 0 ? 'mt-5 border-t border-slate-100 pl-6 pt-5 sm:pl-10 dark:border-slate-800/80' : 'border-t border-slate-200 pt-6 dark:border-slate-800'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-slate-900 dark:text-white">
            {comment.author_name}
          </span>
          <span aria-hidden="true" className="text-slate-400">
            ·
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {formatDate(comment.created_at)}
          </span>
        </div>

        {depth < 2 ? (
          <button
            type="button"
            onClick={() => onReply(comment)}
            className="text-xs font-medium text-pink-700 hover:underline dark:text-pink-300"
          >
            Reply
          </button>
        ) : null}
      </div>

      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {comment.content}
      </p>

      {children.length > 0 ? (
        <div className="mt-2">
          {children.map((child) => (
            <CommentNode
              key={child.id}
              comment={child}
              byParent={byParent}
              onReply={onReply}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function CommentsSection({ postId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replyTo, setReplyTo] = useState(null);

  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getApprovedComments(postId)
      .then((rows) => {
        if (!active) return;
        setComments(rows);
      })
      .catch(() => {
        if (!active) return;
        setComments([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const byParent = useMemo(() => buildCommentTree(comments), [comments]);
  const roots = byParent.get('root') || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      await createComment({
        postId,
        parentId: replyTo?.id || null,
        authorName,
        authorEmail,
        content,
      });
      setAuthorName('');
      setAuthorEmail('');
      setContent('');
      setReplyTo(null);
      setFeedback({
        type: 'success',
        text: 'Thank you! Your comment has been submitted and will appear once approved.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Could not submit your comment.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="comments-heading" className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="comments-heading"
          className="font-display text-2xl font-bold text-slate-900 dark:text-white"
        >
          Comments
        </h2>
        <span className="text-sm tabular-nums text-slate-500 dark:text-slate-400">
          {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-[#121826]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {replyTo ? `Reply to ${replyTo.author_name}` : 'Leave a comment'}
          </h3>
          {replyTo ? (
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Cancel reply
            </button>
          ) : null}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Comments are reviewed before publishing. Your email is never shown publicly.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="comment-name"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Name
            </label>
            <input
              id="comment-name"
              type="text"
              required
              maxLength={120}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Your name"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="comment-email"
              className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Email
            </label>
            <input
              id="comment-email"
              type="email"
              required
              maxLength={254}
              value={authorEmail}
              onChange={(e) => setAuthorEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="comment-content"
            className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Comment
          </label>
          <textarea
            id="comment-content"
            required
            rows={4}
            maxLength={5000}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your thoughts or a question..."
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="h-10 rounded-lg bg-pink-600 px-5 text-sm font-medium text-white transition-colors hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Post comment'}
          </button>

          {feedback ? (
            <p
              role="status"
              className={`text-sm font-medium ${
                feedback.type === 'success'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {feedback.text}
            </p>
          ) : null}
        </div>
      </form>

      <div className="mt-8 space-y-6">
        {loading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading comments...
          </p>
        ) : roots.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No approved comments yet. Start the discussion above.
          </p>
        ) : (
          roots.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              byParent={byParent}
              onReply={(target) => {
                setReplyTo(target);
                document.getElementById('comment-content')?.focus();
              }}
            />
          ))
        )}
      </div>
    </section>
  );
}
