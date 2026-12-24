import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Printer,
} from 'lucide-react';
import { getVisibleCv, isSafeUrl } from '../lib/api';
import {
  CV_PDF_URL,
  DEFAULT_CV_PROFILE,
  DEFAULT_CV_SECTIONS,
} from '../lib/defaultCv';
import { useSite } from '../lib/SiteContext';

function getSafeCvLink(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('tel:')) {
    return trimmed;
  }
  return isSafeUrl(trimmed) ? trimmed : null;
}

function renderSubtitleLines(subtitle) {
  if (!subtitle) return null;
  const lines = subtitle
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return null;

  const bullets = lines.filter((line) => line.startsWith('•') || line.startsWith('- '));
  const plainLines = lines.filter(
    (line) => !line.startsWith('•') && !line.startsWith('- ')
  );

  return (
    <div className="mt-1.5 space-y-2">
      {plainLines.map((line, index) => (
        <p
          key={index}
          className={
            index === 0 && bullets.length > 0
              ? 'text-sm font-medium text-pink-700 dark:text-pink-300'
              : 'text-sm leading-relaxed text-slate-600 dark:text-slate-300'
          }
        >
          {line}
        </p>
      ))}
      {bullets.length > 0 ? (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {bullets.map((line, index) => (
            <li key={index}>{line.replace(/^[•-]\s*/, '')}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ContactValue({ item }) {
  const safeHref = getSafeCvLink(item.url);
  const labelLower = String(item.label || '').toLowerCase();
  const Icon =
    labelLower.includes('phone')
      ? Phone
      : labelLower.includes('email')
      ? Mail
      : labelLower.includes('address') || labelLower.includes('location')
      ? MapPin
      : null;

  return (
    <div className="flex items-start gap-2.5 text-sm">
      {Icon ? (
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-pink-700 dark:text-pink-300" />
      ) : null}
      <div className="min-w-0">
        {!Icon ? (
          <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
            {item.label}
          </span>
        ) : null}
        {safeHref ? (
          <a
            href={safeHref}
            target={safeHref.startsWith('http') ? '_blank' : undefined}
            rel={safeHref.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1 break-all text-slate-700 transition-colors hover:text-pink-700 hover:underline dark:text-slate-200 dark:hover:text-pink-300"
          >
            <span>{item.value || item.url}</span>
            {safeHref.startsWith('http') ? (
              <ExternalLink className="h-3 w-3 shrink-0" />
            ) : null}
          </a>
        ) : (
          <span className="break-words text-slate-700 dark:text-slate-200">
            {item.value}
          </span>
        )}
      </div>
    </div>
  );
}

export default function CvPage() {
  const { settings } = useSite();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('web');

  useEffect(() => {
    let active = true;
    getVisibleCv()
      .then((data) => {
        if (active) setSections(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (active) setError(err.message || '');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const profile = {
    ...DEFAULT_CV_PROFILE,
    ...(settings?.profile && typeof settings.profile === 'object'
      ? Object.fromEntries(
          Object.entries(settings.profile).filter(([, value]) => Boolean(value))
        )
      : {}),
  };

  const pdfUrl = getSafeCvLink(settings?.cv_pdf_url) || CV_PDF_URL;
  const activeSections = sections.length > 0 ? sections : DEFAULT_CV_SECTIONS;
  const isUsingDefault = sections.length === 0;

  const sidebarKeys = new Set(['contact', 'education', 'languages', 'language']);
  const sidebarSections = activeSections.filter((s) =>
    sidebarKeys.has(String(s.key || '').toLowerCase())
  );
  const mainSections = activeSections.filter(
    (s) => !sidebarKeys.has(String(s.key || '').toLowerCase())
  );
  const useTwoColumn = sidebarSections.length > 0 && mainSections.length > 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 md:flex-row md:items-end dark:border-slate-800">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {profile.name}
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-pink-700 dark:text-pink-300">
            {profile.role}
          </p>
          {profile.bio ? (
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
              {profile.bio}
            </p>
          ) : null}
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('web')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                viewMode === 'web'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Web CV
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                viewMode === 'pdf'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              PDF Preview
            </button>
          </div>

          <a
            href={pdfUrl}
            download="Cheat_Mouyyean_CV_Portfolio.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-pink-600 px-4 text-sm font-medium text-white transition-colors hover:bg-pink-700"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </header>

      {error && !isUsingDefault ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      ) : null}

      {viewMode === 'pdf' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-2">
              <FileText className="h-4 w-4 text-pink-700 dark:text-pink-300" />
              Cheat_Mouyyean_CV_Portfolio.pdf
            </span>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-pink-700 hover:underline dark:text-pink-300"
            >
              Open in new tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#121826]">
            <iframe
              src={pdfUrl}
              title="Cheat Mouyyean CV PDF"
              className="h-[820px] w-full"
            />
          </div>
        </section>
      ) : loading ? (
        <div className="space-y-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="space-y-3 border-b border-slate-200 pb-6 dark:border-slate-800"
            >
              <div className="h-6 w-40 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : useTwoColumn ? (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[290px_minmax(0,1fr)]">
          <aside className="space-y-8 lg:border-r lg:border-slate-200 lg:pr-8 dark:lg:border-slate-800">
            {sidebarSections.map((section) => {
              const key = String(section.key || '').toLowerCase();
              return (
                <section key={section.id} className="space-y-4">
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {section.title}
                  </h2>

                  {key === 'contact' ? (
                    <div className="space-y-3">
                      {section.items.map((item) => (
                        <ContactValue key={item.id} item={item} />
                      ))}
                    </div>
                  ) : key === 'languages' || key === 'language' ? (
                    <dl className="divide-y divide-slate-200/80 dark:divide-slate-800">
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-baseline justify-between gap-4 py-2.5 text-sm"
                        >
                          <dt className="font-medium text-slate-800 dark:text-slate-100">
                            {item.label}
                          </dt>
                          <dd className="text-slate-500 dark:text-slate-400">
                            {item.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <div className="space-y-5">
                      {section.items.map((item) => (
                        <div
                          key={item.id}
                          className="border-t border-slate-200/80 pt-4 first:border-t-0 first:pt-0 dark:border-slate-800"
                        >
                          <p className="text-xs font-semibold text-pink-700 dark:text-pink-300">
                            {item.label}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                            {item.value}
                          </p>
                          {renderSubtitleLines(item.subtitle)}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </aside>

          <div className="min-w-0 space-y-10">
            {mainSections.map((section) => (
              <section
                key={section.id}
                className="border-b border-slate-200 pb-8 last:border-b-0 dark:border-slate-800"
              >
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {section.title}
                </h2>

                {section.items.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    No entries yet.
                  </p>
                ) : String(section.key || '').toLowerCase() === 'skills' ? (
                  <dl className="mt-5 divide-y divide-slate-200/80 dark:divide-slate-800">
                    {section.items.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-6"
                      >
                        <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">
                          {item.label}
                        </dt>
                        <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.value}
                          {item.subtitle ? (
                            <p className="mt-1 text-xs font-normal text-slate-600 dark:text-slate-300">
                              {item.subtitle}
                            </p>
                          ) : null}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <div className="mt-6 divide-y divide-slate-200/80 dark:divide-slate-800">
                    {section.items.map((item) => {
                      const safeItemUrl = getSafeCvLink(item.url);
                      return (
                        <div key={item.id} className="py-5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                              {safeItemUrl ? (
                                <a
                                  href={safeItemUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-pink-700 hover:underline dark:text-pink-300"
                                >
                                  {item.value || safeItemUrl}
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                                </a>
                              ) : (
                                item.value
                              )}
                            </h3>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {item.label}
                            </span>
                          </div>
                          {renderSubtitleLines(item.subtitle)}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>{DEFAULT_CV_PROFILE.footer_note}</span>
              <span>{DEFAULT_CV_PROFILE.references_note}</span>
            </footer>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {activeSections.map((section) => (
            <section
              key={section.id}
              className="border-b border-slate-200 pb-8 last:border-b-0 dark:border-slate-800"
            >
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {section.title}
              </h2>
              <dl className="mt-5 space-y-5">
                {section.items.map((item) => {
                  const safeItemUrl = getSafeCvLink(item.url);
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 gap-1.5 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-6"
                    >
                      <dt className="text-sm font-medium text-slate-500 dark:text-slate-400">
                        {item.label}
                      </dt>
                      <dd className="min-w-0">
                        {safeItemUrl ? (
                          <a
                            href={safeItemUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-base font-semibold text-pink-700 hover:underline dark:text-pink-300"
                          >
                            {item.value || safeItemUrl}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-base font-semibold text-slate-900 dark:text-white">
                            {item.value}
                          </span>
                        )}
                        {renderSubtitleLines(item.subtitle)}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
