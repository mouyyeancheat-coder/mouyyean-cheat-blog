import { useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { uploadMediaFile, upsertSiteSetting } from '../../lib/api';
import { useSite } from '../../lib/SiteContext';

export default function SettingsAdminPage() {
  const { settings, reloadSiteData } = useSite();

  const [siteTitle, setSiteTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [cvPdfUrl, setCvPdfUrl] = useState('');
  const [profile, setProfile] = useState({
    name: '',
    role: '',
    location: '',
    email: '',
    bio: '',
    avatar_url: '',
    github_url: '',
    linkedin_url: '',
    website_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setSiteTitle(settings?.site_title || '');
    setTagline(settings?.tagline || '');
    setCvPdfUrl(settings?.cv_pdf_url || '');
    setProfile({
      name: settings?.profile?.name || '',
      role: settings?.profile?.role || '',
      location: settings?.profile?.location || '',
      email: settings?.profile?.email || '',
      bio: settings?.profile?.bio || '',
      avatar_url: settings?.profile?.avatar_url || '',
      github_url: settings?.profile?.github_url || '',
      linkedin_url: settings?.profile?.linkedin_url || '',
      website_url: settings?.profile?.website_url || '',
    });
  }, [settings]);

  const handleUpload = async (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    if (target === 'pdf') setUploadingPdf(true);
    else setUploadingAvatar(true);

    try {
      const uploaded = await uploadMediaFile(file, file.name);
      if (uploaded?.public_url) {
        if (target === 'pdf') setCvPdfUrl(uploaded.public_url);
        else setProfile((p) => ({ ...p, avatar_url: uploaded.public_url }));
      }
      setFeedback({ type: 'success', text: 'File uploaded. Click Save Settings to apply.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      if (target === 'pdf') setUploadingPdf(false);
      else setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await Promise.all([
        upsertSiteSetting('general', {
          site_title: siteTitle.trim(),
          tagline: tagline.trim(),
          cv_pdf_url: cvPdfUrl.trim(),
        }),
        upsertSiteSetting('profile', profile),
      ]);
      await reloadSiteData();
      setFeedback({ type: 'success', text: 'Site settings saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Site Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Update site title, tagline, author profile, and CV PDF download link.
        </p>
      </header>

      {feedback ? (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <form onSubmit={handleSave} className="space-y-6">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121826]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            General
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Site Title
            </label>
            <input
              type="text"
              value={siteTitle}
              onChange={(e) => setSiteTitle(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              CV PDF Link
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={cvPdfUrl}
                onChange={(e) => setCvPdfUrl(e.target.value)}
                placeholder="/cdn/cv/mouyyean-cheat-cv.pdf"
                className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                <Upload className="h-3.5 w-3.5" />
                {uploadingPdf ? '...' : 'Upload PDF'}
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => handleUpload(e, 'pdf')}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121826]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Author Profile
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Role
              </label>
              <input
                type="text"
                value={profile.role}
                onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Location
              </label>
              <input
                type="text"
                value={profile.location}
                onChange={(e) => setProfile((p) => ({ ...p, location: e.target.value }))}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Avatar URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={profile.avatar_url}
                  onChange={(e) => setProfile((p) => ({ ...p, avatar_url: e.target.value }))}
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingAvatar ? '...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload(e, 'avatar')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Bio
            </label>
            <textarea
              rows={3}
              value={profile.bio}
              onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="url"
              value={profile.github_url}
              onChange={(e) => setProfile((p) => ({ ...p, github_url: e.target.value }))}
              placeholder="GitHub URL"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <input
              type="url"
              value={profile.linkedin_url}
              onChange={(e) => setProfile((p) => ({ ...p, linkedin_url: e.target.value }))}
              placeholder="LinkedIn URL"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <input
              type="url"
              value={profile.website_url}
              onChange={(e) => setProfile((p) => ({ ...p, website_url: e.target.value }))}
              placeholder="Website URL"
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="h-11 rounded-lg bg-pink-600 px-6 text-sm font-medium text-white hover:bg-pink-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
}
