import { useState } from 'react';
import { FileText } from 'lucide-react';
import { isSafeUrl } from '../lib/api';

const DEFAULT_FALLBACK = '/src/assets/images/post_cover_fallback_1798095854088.jpg';

export default function SafeImage({
  src,
  alt = '',
  className = '',
  fallbackSrc = DEFAULT_FALLBACK,
  fallbackLabel = '',
}) {
  const [failed, setFailed] = useState(false);
  const validSrc = !failed && isSafeUrl(src) ? src : null;

  if (validSrc) {
    return (
      <img
        src={validSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  if (fallbackSrc && !failed) {
    return (
      <img
        src={fallbackSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-slate-100 text-slate-400 dark:bg-slate-800/80 dark:text-slate-500 ${className}`}
      role="img"
      aria-label={alt || fallbackLabel || 'Image unavailable'}
    >
      <FileText className="h-8 w-8 opacity-70" />
      {fallbackLabel ? (
        <span className="mt-2 px-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
          {fallbackLabel}
        </span>
      ) : null}
    </div>
  );
}
