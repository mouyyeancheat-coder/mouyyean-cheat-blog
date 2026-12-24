import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getCategories, getRecentPosts, getSiteSettings, getTags } from './api';

import { CV_PDF_URL, DEFAULT_CV_PROFILE } from './defaultCv';

const SiteContext = createContext(null);

const DEFAULT_SETTINGS = {
  site_title: 'Mouyyean Cheat',
  tagline: 'Notes on digital economy, marketing, web development, and practical work.',
  cv_pdf_url: CV_PDF_URL,
  profile: {
    name: DEFAULT_CV_PROFILE.name,
    role: DEFAULT_CV_PROFILE.role,
    location: DEFAULT_CV_PROFILE.location,
    email: DEFAULT_CV_PROFILE.email,
    bio: DEFAULT_CV_PROFILE.bio,
    avatar_url: '',
    github_url: '',
    linkedin_url: DEFAULT_CV_PROFILE.linkedin_url,
    website_url: '',
  },
};

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const reloadSiteData = useCallback(async () => {
    try {
      const [rawSettings, nextCategories, nextTags, nextRecent] =
        await Promise.all([
          getSiteSettings().catch(() => ({})),
          getCategories().catch(() => []),
          getTags().catch(() => []),
          getRecentPosts(5).catch(() => []),
        ]);

      const mergedProfile = {
        ...DEFAULT_SETTINGS.profile,
        ...(rawSettings?.profile && typeof rawSettings.profile === 'object'
          ? rawSettings.profile
          : {}),
      };

      const merged = {
        ...DEFAULT_SETTINGS,
        ...(rawSettings?.general && typeof rawSettings.general === 'object'
          ? rawSettings.general
          : {}),
        site_title:
          rawSettings?.site_title?.text ||
          rawSettings?.general?.site_title ||
          (typeof rawSettings?.site_title === 'string'
            ? rawSettings.site_title
            : DEFAULT_SETTINGS.site_title),
        tagline:
          rawSettings?.tagline?.text ||
          rawSettings?.general?.tagline ||
          (typeof rawSettings?.tagline === 'string'
            ? rawSettings.tagline
            : DEFAULT_SETTINGS.tagline),
        cv_pdf_url:
          rawSettings?.cv_pdf_url?.url ||
          rawSettings?.general?.cv_pdf_url ||
          (typeof rawSettings?.cv_pdf_url === 'string' && rawSettings.cv_pdf_url
            ? rawSettings.cv_pdf_url
            : CV_PDF_URL),
        profile: mergedProfile,
      };

      setSettings(merged);
      setCategories(nextCategories);
      setTags(nextTags);
      setRecentPosts(nextRecent);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadSiteData();
  }, [reloadSiteData]);

  useEffect(() => {
    if (settings?.site_title) {
      document.title = `${settings.site_title} — Blog`;
    }
  }, [settings?.site_title]);

  const value = useMemo(
    () => ({
      settings,
      categories,
      tags,
      recentPosts,
      loading,
      reloadSiteData,
    }),
    [settings, categories, tags, recentPosts, loading, reloadSiteData]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error('useSite must be used within a SiteProvider.');
  }
  return ctx;
}
