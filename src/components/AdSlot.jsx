import { useEffect, useRef, useState } from 'react';
import {
  getActiveAdsBySlot,
  isSafeUrl,
  trackAdClick,
  trackAdImpression,
} from '../lib/api';

function ScriptAdUnit({ html }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';
    if (!html || !html.trim()) return;

    const template = document.createElement('template');
    template.innerHTML = html;

    const fragment = document.createDocumentFragment();
    const scriptsToRun = [];

    const walk = (node, targetParent) => {
      if (node.nodeType === Node.ELEMENT_NODE && node.tagName.toLowerCase() === 'script') {
        scriptsToRun.push({ source: node, parent: targetParent });
        // Placeholder comment preserves script insertion position in the DOM
        const placeholder = document.createComment('ad-script');
        targetParent.appendChild(placeholder);
        scriptsToRun[scriptsToRun.length - 1].placeholder = placeholder;
        return;
      }

      const clone = node.cloneNode(false);
      targetParent.appendChild(clone);

      if (node.childNodes && node.childNodes.length > 0) {
        node.childNodes.forEach((child) => walk(child, clone));
      }
    };

    template.content.childNodes.forEach((child) => walk(child, fragment));
    container.appendChild(fragment);

    // innerHTML does not execute <script> tags — recreate each script element explicitly
    scriptsToRun.forEach(({ source, placeholder }) => {
      const script = document.createElement('script');
      Array.from(source.attributes).forEach((attr) => {
        script.setAttribute(attr.name, attr.value);
      });
      if (source.textContent) {
        script.textContent = source.textContent;
      }
      if (placeholder && placeholder.parentNode) {
        placeholder.parentNode.replaceChild(script, placeholder);
      } else {
        container.appendChild(script);
      }
    });

    return () => {
      container.innerHTML = '';
    };
  }, [html]);

  return <div ref={containerRef} className="w-full overflow-hidden" />;
}

function AdItem({ ad, className = '' }) {
  const wrapperRef = useRef(null);
  const impressionSentRef = useRef(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !ad?.id || impressionSentRef.current) return;

    const sendImpression = () => {
      if (impressionSentRef.current) return;
      impressionSentRef.current = true;
      trackAdImpression(ad.id);
    };

    if (typeof IntersectionObserver === 'undefined') {
      sendImpression();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          sendImpression();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ad?.id]);

  const handleClick = () => {
    if (ad?.id) {
      trackAdClick(ad.id);
    }
  };

  const dimensionStyle = {};
  if (ad.width) dimensionStyle.maxWidth = `${ad.width}px`;
  if (ad.height) dimensionStyle.minHeight = `${ad.height}px`;

  if (ad.ad_type === 'script') {
    return (
      <div
        ref={wrapperRef}
        className={`w-full overflow-hidden ${className}`}
        data-ad-slot={ad.slot}
        style={dimensionStyle}
      >
        <p className="mb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
          Sponsored
        </p>
        <ScriptAdUnit html={ad.script_code} />
      </div>
    );
  }

  const safeImage = isSafeUrl(ad.image_url) ? ad.image_url : null;
  const safeLink = isSafeUrl(ad.link_url) ? ad.link_url : null;

  if (!safeImage) return null;

  const imageEl = (
    <img
      src={safeImage}
      alt={ad.name || 'Advertisement'}
      referrerPolicy="no-referrer"
      loading="lazy"
      className="mx-auto block h-auto max-w-full rounded-lg border border-slate-200 object-cover dark:border-slate-800"
      style={
        ad.width || ad.height
          ? {
              maxWidth: ad.width ? `${ad.width}px` : '100%',
              maxHeight: ad.height ? `${ad.height}px` : undefined,
            }
          : undefined
      }
    />
  );

  return (
    <div
      ref={wrapperRef}
      className={`w-full text-center ${className}`}
      data-ad-slot={ad.slot}
    >
      <p className="mb-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
        Sponsored
      </p>
      {safeLink ? (
        <a
          href={safeLink}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleClick}
          className="inline-block max-w-full transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0b0f17]"
        >
          {imageEl}
        </a>
      ) : (
        imageEl
      )}
    </div>
  );
}

export default function AdSlot({ slot, className = '' }) {
  const [ads, setAds] = useState([]);

  useEffect(() => {
    let active = true;
    getActiveAdsBySlot(slot)
      .then((rows) => {
        if (!active) return;
        setAds(rows);
      })
      .catch(() => {
        if (!active) return;
        setAds([]);
      });
    return () => {
      active = false;
    };
  }, [slot]);

  if (ads.length === 0) return null;

  return (
    <div className={`space-y-4 ${className}`}>
      {ads.map((ad) => (
        <AdItem key={ad.id} ad={ad} />
      ))}
    </div>
  );
}
