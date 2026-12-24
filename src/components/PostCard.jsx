import { Link } from 'react-router-dom';
import { formatDate } from '../lib/api';
import SafeImage from './SafeImage';

export default function PostCard({ post, featured = false }) {
  const dateText = formatDate(post.published_at || post.created_at);

  if (featured) {
    return (
      <article className="group grid grid-cols-1 items-stretch gap-6 border-b border-slate-200 pb-10 md:grid-cols-2 dark:border-slate-800">
        <Link
          to={`/post/${post.slug}`}
          className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
        >
          <SafeImage
            src={post.cover_url}
            alt={post.title}
            fallbackLabel={post.category?.name || post.title}
            className="aspect-[16/10] h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </Link>

        <div className="flex flex-col justify-center">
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
          </div>

          <h2 className="mt-3 text-balance font-display text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            <Link
              to={`/post/${post.slug}`}
              className="transition-colors group-hover:text-pink-700 dark:group-hover:text-pink-300"
            >
              {post.title}
            </Link>
          </h2>

          {post.excerpt ? (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-300">
              {post.excerpt}
            </p>
          ) : null}

          <div className="mt-5">
            <Link
              to={`/post/${post.slug}`}
              className="text-sm font-medium text-pink-700 underline-offset-4 hover:underline dark:text-pink-300"
            >
              Read article
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col border-b border-slate-200 pb-8 dark:border-slate-800">
      <Link
        to={`/post/${post.slug}`}
        className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800"
      >
        <SafeImage
          src={post.cover_url}
          alt={post.title}
          fallbackLabel={post.category?.name || post.title}
          className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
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
      </div>

      <h3 className="mt-2 text-balance font-display text-xl font-semibold leading-snug tracking-tight text-slate-900 dark:text-white">
        <Link
          to={`/post/${post.slug}`}
          className="transition-colors group-hover:text-pink-700 dark:group-hover:text-pink-300"
        >
          {post.title}
        </Link>
      </h3>

      {post.excerpt ? (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {post.excerpt}
        </p>
      ) : null}

      {post.tags && post.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {post.tags.slice(0, 3).map((tag, idx) => (
            <span key={tag.id} className="inline-flex items-center gap-2">
              {idx > 0 ? <span aria-hidden="true">/</span> : null}
              <Link
                to={`/tag/${tag.slug}`}
                className="hover:text-pink-700 hover:underline dark:hover:text-pink-300"
              >
                {tag.name}
              </Link>
            </span>
          ))}
        </div>
      ) : null}
    </article>
  );
}
