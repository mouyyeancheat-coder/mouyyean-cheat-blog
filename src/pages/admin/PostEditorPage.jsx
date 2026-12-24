import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import {
  createPost,
  estimateReadingTime,
  getAdminPostById,
  getCategories,
  renderSafeContent,
  slugify,
  updatePost,
  uploadMediaFile,
} from '../../lib/api';
import { useAuth } from '../../lib/AuthContext';
import { useSite } from '../../lib/SiteContext';

export default function PostEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { reloadSiteData } = useSite();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [activeTab, setActiveTab] = useState('split');
  const [feedback, setFeedback] = useState(null);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    category_id: '',
    excerpt: '',
    content: '',
    content_format: 'markdown',
    cover_url: '',
    status: 'draft',
    is_featured: false,
    reading_time: 1,
    published_at: null,
    tagsInput: '',
  });

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let active = true;
    setLoading(true);
    getAdminPostById(id)
      .then((post) => {
        if (!active) return;
        if (!post) {
          setFeedback({ type: 'error', text: 'Post not found.' });
          return;
        }
        setForm({
          title: post.title || '',
          slug: post.slug || '',
          category_id: post.category_id || '',
          excerpt: post.excerpt || '',
          content: post.content || '',
          content_format: post.content_format || 'markdown',
          cover_url: post.cover_url || '',
          status: post.status || 'draft',
          is_featured: Boolean(post.is_featured),
          reading_time: post.reading_time || 1,
          published_at: post.published_at || null,
          tagsInput: (post.tags || []).map((t) => t.name).join(', '),
        });
      })
      .catch((err) => {
        if (active) setFeedback({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const previewHtml = useMemo(
    () => renderSafeContent(form.content, form.content_format),
    [form.content, form.content_format]
  );

  const handleTitleChange = (value) => {
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugLocked ? prev.slug : slugify(value),
    }));
  };

  const handleContentChange = (value) => {
    setForm((prev) => ({
      ...prev,
      content: value,
      reading_time: estimateReadingTime(value, prev.content_format),
    }));
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setFeedback(null);
    try {
      const uploaded = await uploadMediaFile(file, form.title || file.name);
      if (uploaded?.public_url) {
        setForm((prev) => ({ ...prev, cover_url: uploaded.public_url }));
        setFeedback({ type: 'success', text: 'Cover image uploaded.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSave = async (nextStatus = form.status) => {
    setFeedback(null);
    if (!form.title.trim()) {
      setFeedback({ type: 'error', text: 'Title is required.' });
      return;
    }

    setSaving(true);
    try {
      const tagNames = form.tagsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        author_id: user?.id || null,
        category_id: form.category_id || null,
        title: form.title,
        slug: form.slug || slugify(form.title),
        excerpt: form.excerpt,
        content: form.content,
        content_format: form.content_format,
        cover_url: form.cover_url || null,
        status: nextStatus,
        is_featured: form.is_featured,
        reading_time: Math.max(1, Number(form.reading_time) || 1),
        published_at: form.published_at,
        tagNames,
      };

      const saved = isEditing
        ? await updatePost(id, payload)
        : await createPost(payload);

      await reloadSiteData();
      setFeedback({
        type: 'success',
        text: nextStatus === 'published' ? 'Post published.' : 'Draft saved.',
      });

      if (!isEditing && saved?.id) {
        navigate(`/admin/posts/${saved.id}`, { replace: true });
      } else if (saved) {
        setForm((prev) => ({
          ...prev,
          slug: saved.slug,
          status: saved.status,
          published_at: saved.published_at,
        }));
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to save post.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-sm text-slate-500">Loading editor...</p>;
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800">
        <div>
          <Link
            to="/admin/posts"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-pink-700 dark:text-slate-400 dark:hover:text-pink-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to posts
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isEditing ? 'Edit Post' : 'New Post'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Save draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('published')}
            className="h-10 rounded-lg bg-pink-600 px-4 text-sm font-medium text-white hover:bg-pink-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : form.status === 'published' ? 'Update & keep live' : 'Publish'}
          </button>
        </div>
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

      <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2 dark:border-slate-800 dark:bg-[#121826]">
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Title
          </label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Write a clear, descriptive article title"
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-base font-medium text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Slug
          </label>
          <input
            type="text"
            value={form.slug}
            onChange={(e) => {
              setSlugLocked(true);
              setForm((prev) => ({ ...prev, slug: e.target.value }));
            }}
            onBlur={() =>
              setForm((prev) => ({ ...prev, slug: slugify(prev.slug || prev.title) }))
            }
            placeholder="auto-generated-from-title"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Category
          </label>
          <select
            value={form.category_id}
            onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          >
            <option value="">Uncategorized</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Excerpt
          </label>
          <textarea
            rows={2}
            value={form.excerpt}
            onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
            placeholder="Short summary shown on cards and search results..."
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Cover image URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.cover_url}
              onChange={(e) => setForm((prev) => ({ ...prev, cover_url: e.target.value }))}
              placeholder="/cdn/covers/..."
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
            <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              <Upload className="h-3.5 w-3.5" />
              {uploadingCover ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Tags (comma separated)
          </label>
          <input
            type="text"
            value={form.tagsInput}
            onChange={(e) => setForm((prev) => ({ ...prev, tagsInput: e.target.value }))}
            placeholder="React, Supabase, Cloudflare"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-pink-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 md:col-span-2">
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Format
            </label>
            <select
              value={form.content_format}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  content_format: e.target.value,
                  reading_time: estimateReadingTime(prev.content, e.target.value),
                }))
              }
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            >
              <option value="markdown">Markdown</option>
              <option value="html">HTML</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Reading time (min)
            </label>
            <input
              type="number"
              min={1}
              value={form.reading_time}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, reading_time: Number(e.target.value) || 1 }))
              }
              className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-[#0b0f17] dark:text-slate-100"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_featured: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-pink-700 focus:ring-pink-500"
            />
            Featured post on homepage
          </label>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Content ({form.content_format === 'html' ? 'HTML' : 'Markdown'})
          </span>
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {[
              { key: 'write', label: 'Write' },
              { key: 'split', label: 'Split' },
              { key: 'preview', label: 'Preview' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                  activeTab === tab.key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#121826] dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid min-h-[420px] grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 ${
            activeTab === 'split' ? 'lg:grid-cols-2 lg:divide-x lg:divide-y-0' : ''
          }`}
        >
          {activeTab !== 'preview' ? (
            <textarea
              value={form.content}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder={
                form.content_format === 'html'
                  ? '<h2>Heading</h2>\n<p>Write article HTML here...</p>'
                  : '## Heading\n\nWrite your article in Markdown...'
              }
              className="min-h-[420px] w-full resize-y bg-transparent p-4 font-mono text-sm leading-relaxed text-slate-900 focus:outline-none dark:text-slate-100"
            />
          ) : null}

          {activeTab !== 'write' ? (
            <div className="max-h-[640px] overflow-y-auto p-5">
              <div
                className="prose prose-slate max-w-none prose-headings:font-display dark:prose-invert"
                dangerouslySetInnerHTML={{
                  __html:
                    previewHtml ||
                    '<p class="text-slate-400">Live preview appears here...</p>',
                }}
              />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
