import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { isSafeUrl } from '../lib/api';
import { useSite } from '../lib/SiteContext';
import SafeImage from '../components/SafeImage';

const WORKSPACE_IMAGE = '/src/assets/images/blog_hero_desk_1798095854176.jpg';

export default function AboutPage() {
  const { settings } = useSite();
  const profile = settings?.profile || {};

  const links = [
    { label: 'GitHub', url: profile.github_url },
    { label: 'LinkedIn', url: profile.linkedin_url },
    { label: 'Website', url: profile.website_url },
  ].filter((item) => isSafeUrl(item.url));

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header className="grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-10 md:grid-cols-[minmax(0,1fr)_320px] dark:border-slate-800">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-medium text-pink-700 dark:text-pink-300">
            About
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {profile.name || settings?.site_title || 'Mouyyean Cheat'}
          </h1>
          <p className="mt-2 text-base font-medium text-slate-600 dark:text-slate-300">
            {profile.role || 'Student in Digital Economy'}
            {profile.location ? ` · ${profile.location}` : ''}
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
            {profile.bio ||
              'Motivated Digital Economy student with experience in marketing, graphic design, and content planning. Passionate about creating engaging digital content, building brand awareness, and contributing to creative marketing campaigns.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link
              to="/cv"
              className="inline-flex h-10 items-center rounded-lg bg-pink-600 px-5 text-sm font-medium text-white transition-colors hover:bg-pink-700"
            >
              View CV
            </Link>
            <Link
              to="/contact"
              className="inline-flex h-10 items-center rounded-lg border border-slate-200 px-5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Get in touch
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
          <SafeImage
            src={profile.avatar_url || WORKSPACE_IMAGE}
            alt={profile.name || 'Author workspace'}
            fallbackSrc={WORKSPACE_IMAGE}
            className="aspect-[4/3] h-full w-full object-cover"
          />
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          What this blog covers
        </h2>
        <p className="max-w-2xl text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
          Every article starts from a real engineering task or bug encountered at work—frontend architecture with React, SQL modeling and security rules in Supabase, edge APIs on Cloudflare Workers, and clear write-ups meant to save other developers time.
        </p>

        {links.length > 0 ? (
          <div className="flex flex-wrap items-center gap-6 pt-4">
            {links.map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-pink-700 hover:underline dark:text-pink-300"
              >
                {item.label}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
