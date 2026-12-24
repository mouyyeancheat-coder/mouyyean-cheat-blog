import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import {
  formatDate,
  getPostBySlug,
  getRelatedPosts,
  incrementPostViews,
  renderSafeContent,
} from '../lib/api';
import { useSite } from '../lib/SiteContext';
import AdSlot from '../components/AdSlot';
import CommentsSection from '../components/CommentsSection';
import PostCard from '../components/PostCard';
import SafeImage from '../components/SafeImage';

function splitHtmlMidpoint(html) {
  if (!html) return { before: '', after: '' };
  const matches = Array.from(html.matchAll(/<\/p>|<\/h2>|<\/h3>|<\/pre>/gi));
  if (matches.length < 4) {
    return { before: html, after: '' };
  }
  const mid = matches[Math.floor(matches.length / 2)];
  const splitIndex = (mid.index || 0) + mid[0].length;
  return {
    before: html.slice(0, splitIndex),
    after: html.slice(splitIndex),
  };
}

export default function PostDetailPage() {
  const { slug } = useParams();
  const { settings } = useSite();

  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const viewedSlugRef = useRef('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRelated([]);

    getPostBySlug(slug)
      .then((data) => {
        if (!active) return;
        setPost(data);
        if (data?.title) {
          document.title = `${data.title} — ${settings?.site_title || 'Mouyyean Cheat'}`;
        }
        if (data?.id && viewedSlugRef.current !== slug) {
          viewedSlugRef.current = slug;
          incrementPostViews(data.id);
        }
        if (data?.id && data?.category_id) {
          getRelatedPosts(data.id, data.category_id, 2)
            .then((rows) => {
              if (active) setRelated(rows);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load this article.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, settings?.site_title]);

  const sanitizedHtml = useMemo(() => {
    if (!post) return '';
    return renderSafeContent(post.content, post.content_format);
  }, [post]);

  const { before, after } = useMemo(
    () => splitHtmlMidpoint(sanitizedHtml),
    [sanitizedHtml]
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-4 w-28 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        <div className="aspect-[16/9] w-full animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-3 pt-4">
          <div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-11/12 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error}
      </div>
    );
  }

  if (!post) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-10 text-center dark:border-slate-800 dark:bg-[#121826]">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Article not found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This post may have been unpublished or moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-pink-600 px-5 text-sm font-medium text-white hover:bg-pink-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
      </div>
    );
  }

  const author = settings?.profile || {};
  const dateText = formatDate(post.published_at || post.created_at);

  return (
    <article className="min-w-0">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-pink-700 dark:text-slate-400 dark:hover:text-pink-300"
      >
        <ArrowLeft className="h-4 w-4" />
        All articles
      </Link>

      <header className="mt-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {post.category ? (
            <Link
              to={`/category/${post.category.slug}`}
              className="font-medium text-pink-700 hover:underline dark:text-pink-300"
            >
              {post.category.name}
            </Link>
          ) : null}
          {post.category && dateText ? <span aria-hidden="true">·</span> : null}
          {dateText ? <span>{dateText}</span> : null}
          {post.reading_time ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{post.reading_time} min read</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Eye className="h-3.5 w-3.5" />
            {(Number(post.views) || 0) + 1} views
          </span>
        </div>

        <h1 className="mt-3 text-balance font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {post.title}
        </h1>

        {post.excerpt ? (
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            {post.excerpt}
          </p>
        ) : null}
      </header>

      {post.cover_url ? (
        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
          <SafeImage
            src={post.cover_url}
            alt={post.title}
            className="aspect-[16/9] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="prose prose-slate mt-8 max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-pink-700 hover:prose-a:text-pink-800 prose-img:rounded-xl dark:prose-invert dark:prose-a:text-pink-300">
        <div dangerouslySetInnerHTML={{ __html: before }} />
      </div>

      {after ? (
        <>
          <AdSlot slot="in_article" className="my-8" />
          <div className="prose prose-slate max-w-none prose-headings:font-display prose-headings:tracking-tight prose-a:text-pink-700 hover:prose-a:text-pink-800 prose-img:rounded-xl dark:prose-invert dark:prose-a:text-pink-300">
            <div dangerouslySetInnerHTML={{ __html: after }} />
          </div>
        </>
      ) : (
        <AdSlot slot="in_article" className="my-8" />
      )}

      {post.tags && post.tags.length > 0 ? (
        <div className="mt-10 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6 text-sm dark:border-slate-800">
          <span className="font-medium text-slate-900 dark:text-white">Tags:</span>
          {post.tags.map((tag, idx) => (
            <span key={tag.id} className="inline-flex items-center gap-3">
              {idx > 0 ? (
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
              ) : null}
              <Link
                to={`/tag/${tag.slug}`}
                className="text-slate-600 underline-offset-4 hover:text-pink-700 hover:underline dark:text-slate-300 dark:hover:text-pink-300"
              >
                {tag.name}
              </Link>
            </span>
          ))}
        </div>
      ) : null}

      <AdSlot slot="below_post" className="mt-10" />

      <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-[#121826]">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Written by
        </p>
        <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
          {author.name || settings?.site_title || 'Mouyyean Cheat'}
        </p>
        {author.bio ? (
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {author.bio}
          </p>
        ) : null}
      </div>

      {related.length > 0 ? (
        <section className="mt-12 border-t border-slate-200 pt-10 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Related Articles
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2">
            {related.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      ) : null}

      <CommentsSection postId={post.id} />
    </article>
  );
}
