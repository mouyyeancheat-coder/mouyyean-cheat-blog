import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { isSupabaseConfigured, supabase } from './supabase';

// ----------------------------------------------------------------------------
// Constants & Helpers
// ----------------------------------------------------------------------------

const PUBLIC_POST_COLUMNS = [
  'id',
  'author_id',
  'category_id',
  'title',
  'slug',
  'excerpt',
  'content',
  'content_format',
  'cover_url',
  'status',
  'is_featured',
  'views',
  'reading_time',
  'published_at',
  'created_at',
  'updated_at',
  'category:categories(id, name, slug)',
  'post_tags(tag:tags(id, name, slug))',
].join(', ');

const PUBLIC_POST_LIST_COLUMNS = [
  'id',
  'author_id',
  'category_id',
  'title',
  'slug',
  'excerpt',
  'cover_url',
  'status',
  'is_featured',
  'views',
  'reading_time',
  'published_at',
  'created_at',
  'updated_at',
  'category:categories(id, name, slug)',
  'post_tags(tag:tags(id, name, slug))',
].join(', ');

const PUBLIC_COMMENT_COLUMNS =
  'id, post_id, parent_id, author_name, content, is_approved, created_at';

const ADMIN_COMMENT_COLUMNS =
  'id, post_id, parent_id, author_name, author_email, content, is_approved, created_at, post:posts(id, title, slug)';

const AD_COLUMNS =
  'id, name, slot, ad_type, image_url, link_url, script_code, width, height, position, is_active, starts_at, ends_at, impressions, clicks';

export const AD_SLOTS = [
  { value: 'header', label: 'Header Banner' },
  { value: 'sidebar_top', label: 'Sidebar Top' },
  { value: 'sidebar_bottom', label: 'Sidebar Bottom' },
  { value: 'in_article', label: 'In-Article (Mid Content)' },
  { value: 'below_post', label: 'Below Post' },
  { value: 'footer', label: 'Footer Banner' },
];

export function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function estimateReadingTime(content, contentFormat = 'markdown') {
  const raw = String(content || '');
  const text =
    contentFormat === 'html'
      ? raw.replace(/<[^>]*>/g, ' ')
      : raw
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/[#>*_`~\-[\]()]/g, ' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function isSafeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function renderSafeContent(content, contentFormat = 'markdown') {
  const raw = String(content || '');
  const html =
    contentFormat === 'html'
      ? raw
      : marked.parse(raw, {
          gfm: true,
          breaks: true,
          async: false,
        });
  return DOMPurify.sanitize(String(html), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover'],
  });
}

function escapeLikePattern(value) {
  return String(value || '').replace(/[\\%_]/g, '\\$&');
}

function normalizePost(post) {
  if (!post) return null;
  const tags = Array.isArray(post.post_tags)
    ? post.post_tags.map((row) => row?.tag).filter(Boolean)
    : [];
  const { post_tags: _ignored, ...rest } = post;
  return { ...rest, tags };
}

function isAdInSchedule(ad, nowMs = Date.now()) {
  if (!ad || !ad.is_active) return false;
  if (ad.starts_at && new Date(ad.starts_at).getTime() > nowMs) return false;
  if (ad.ends_at && new Date(ad.ends_at).getTime() < nowMs) return false;
  return true;
}

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.'
    );
  }
  return supabase;
}

async function getAccessToken() {
  const client = requireClient();
  const { data, error } = await client.auth.getSession();
  if (error || !data?.session?.access_token) {
    throw new Error('You must be signed in as admin to perform this action.');
  }
  return data.session.access_token;
}

function throwIfError(error) {
  if (error) {
    throw new Error(error.message || 'Database request failed.');
  }
}

// ----------------------------------------------------------------------------
// Auth / Profile
// ----------------------------------------------------------------------------

export async function getCurrentProfile(userId) {
  if (!userId || !isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, bio, is_admin, created_at')
    .eq('id', userId)
    .maybeSingle();

  throwIfError(error);
  return data;
}

export async function updateProfile(userId, { full_name, avatar_url, bio }) {
  const client = requireClient();
  const { data, error } = await client
    .from('profiles')
    .update({
      full_name: String(full_name || '').trim(),
      avatar_url: avatar_url ? String(avatar_url).trim() : null,
      bio: String(bio || '').trim(),
    })
    .eq('id', userId)
    .select('id, email, full_name, avatar_url, bio, is_admin, created_at')
    .single();

  throwIfError(error);
  return data;
}

// ----------------------------------------------------------------------------
// Public Posts
// ----------------------------------------------------------------------------

export async function getPublishedPosts({
  page = 1,
  pageSize = 9,
  categorySlug = '',
  tagSlug = '',
  search = '',
  featuredOnly = false,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 9));

  if (!isSupabaseConfigured || !supabase) {
    return {
      posts: [],
      total: 0,
      page: safePage,
      pageSize: safePageSize,
      totalPages: 1,
      category: null,
      tag: null,
    };
  }

  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let category = null;
  let tag = null;
  let tagPostIds = null;

  if (categorySlug) {
    category = await getCategoryBySlug(categorySlug);
    if (!category) {
      return {
        posts: [],
        total: 0,
        page: safePage,
        pageSize: safePageSize,
        totalPages: 1,
        category: null,
        tag: null,
      };
    }
  }

  if (tagSlug) {
    tag = await getTagBySlug(tagSlug);
    if (!tag) {
      return {
        posts: [],
        total: 0,
        page: safePage,
        pageSize: safePageSize,
        totalPages: 1,
        category,
        tag: null,
      };
    }

    const { data: links, error: linkError } = await supabase
      .from('post_tags')
      .select('post_id')
      .eq('tag_id', tag.id);

    throwIfError(linkError);
    tagPostIds = (links || []).map((row) => row.post_id);
    if (tagPostIds.length === 0) {
      return {
        posts: [],
        total: 0,
        page: safePage,
        pageSize: safePageSize,
        totalPages: 1,
        category,
        tag,
      };
    }
  }

  let query = supabase
    .from('posts')
    .select(PUBLIC_POST_LIST_COLUMNS, { count: 'exact' })
    .eq('status', 'published');

  if (category) {
    query = query.eq('category_id', category.id);
  }

  if (tagPostIds) {
    query = query.in('id', tagPostIds);
  }

  if (featuredOnly) {
    query = query.eq('is_featured', true);
  }

  const trimmedSearch = String(search || '').trim().slice(0, 120);
  if (trimmedSearch) {
    query = query.ilike('title', `%${escapeLikePattern(trimmedSearch)}%`);
  }

  const { data, error, count } = await query
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  throwIfError(error);

  const total = count || 0;
  return {
    posts: (data || []).map(normalizePost),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
    category,
    tag,
  };
}

export async function getPostBySlug(slug) {
  const cleanSlug = String(slug || '').trim();
  if (!cleanSlug || !isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('posts')
    .select(PUBLIC_POST_COLUMNS)
    .eq('slug', cleanSlug)
    .eq('status', 'published')
    .maybeSingle();

  throwIfError(error);
  return normalizePost(data);
}

export async function getRecentPosts(limit = 5) {
  if (!isSupabaseConfigured || !supabase) return [];
  const safeLimit = Math.min(20, Math.max(1, Number(limit) || 5));
  const { data, error } = await supabase
    .from('posts')
    .select('id, title, slug, cover_url, published_at, created_at, reading_time, views')
    .eq('status', 'published')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(safeLimit);

  throwIfError(error);
  return data || [];
}

export async function getRelatedPosts(postId, categoryId, limit = 3) {
  if (!postId || !categoryId || !isSupabaseConfigured || !supabase) return [];
  const safeLimit = Math.min(10, Math.max(1, Number(limit) || 3));

  const { data, error } = await supabase
    .from('posts')
    .select(PUBLIC_POST_LIST_COLUMNS)
    .eq('status', 'published')
    .eq('category_id', categoryId)
    .neq('id', postId)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(safeLimit);

  throwIfError(error);
  return (data || []).map(normalizePost);
}

export async function incrementPostViews(postId) {
  if (!postId || !isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('increment_post_views', {
    target_post_id: postId,
  });
  if (error) {
    console.warn('Failed to increment post views:', error.message);
  }
}

// ----------------------------------------------------------------------------
// Public Categories & Tags
// ----------------------------------------------------------------------------

export async function getCategories() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, created_at')
    .order('name', { ascending: true });

  throwIfError(error);
  return data || [];
}

export async function getCategoryBySlug(slug) {
  const cleanSlug = String(slug || '').trim();
  if (!cleanSlug || !isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('categories')
    .select('id, name, slug, description, created_at')
    .eq('slug', cleanSlug)
    .maybeSingle();

  throwIfError(error);
  return data;
}

export async function getTags() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('tags')
    .select('id, name, slug')
    .order('name', { ascending: true });

  throwIfError(error);
  return data || [];
}

export async function getTagBySlug(slug) {
  const cleanSlug = String(slug || '').trim();
  if (!cleanSlug || !isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('tags')
    .select('id, name, slug')
    .eq('slug', cleanSlug)
    .maybeSingle();

  throwIfError(error);
  return data;
}

// ----------------------------------------------------------------------------
// Public Comments
// ----------------------------------------------------------------------------

export async function getApprovedComments(postId) {
  if (!postId || !isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('comments')
    .select(PUBLIC_COMMENT_COLUMNS)
    .eq('post_id', postId)
    .eq('is_approved', true)
    .order('created_at', { ascending: true });

  throwIfError(error);
  return data || [];
}

export async function createComment({
  postId,
  parentId = null,
  authorName,
  authorEmail,
  content,
}) {
  const client = requireClient();
  const payload = {
    post_id: postId,
    parent_id: parentId || null,
    author_name: String(authorName || '').trim(),
    author_email: String(authorEmail || '').trim().toLowerCase(),
    content: String(content || '').trim(),
    is_approved: false,
  };

  if (!payload.post_id || !payload.author_name || !payload.author_email || !payload.content) {
    throw new Error('Please complete all required comment fields.');
  }

  const { error } = await client.from('comments').insert(payload);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Public Ads
// ----------------------------------------------------------------------------

export async function getActiveAdsBySlot(slot) {
  if (!slot || !isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('ads')
    .select(AD_COLUMNS)
    .eq('slot', slot)
    .eq('is_active', true)
    .order('position', { ascending: true });

  throwIfError(error);
  const nowMs = Date.now();
  return (data || []).filter((ad) => isAdInSchedule(ad, nowMs));
}

export async function trackAdImpression(adId) {
  if (!adId || !isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('increment_ad_impressions', {
    target_ad_id: adId,
  });
  if (error) {
    console.warn('Failed to track ad impression:', error.message);
  }
}

export async function trackAdClick(adId) {
  if (!adId || !isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.rpc('increment_ad_clicks', {
    target_ad_id: adId,
  });
  if (error) {
    console.warn('Failed to track ad click:', error.message);
  }
}

// ----------------------------------------------------------------------------
// Public CV, Site Settings, Newsletter, Contact
// ----------------------------------------------------------------------------

export async function getVisibleCv() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data: sections, error: sectionError } = await supabase
    .from('cv_sections')
    .select('id, key, title, icon, position, is_visible')
    .eq('is_visible', true)
    .order('position', { ascending: true });

  throwIfError(sectionError);
  if (!sections || sections.length === 0) return [];

  const sectionIds = sections.map((s) => s.id);
  const { data: items, error: itemError } = await supabase
    .from('cv_items')
    .select('id, section_id, label, value, subtitle, url, position')
    .in('section_id', sectionIds)
    .order('position', { ascending: true });

  throwIfError(itemError);

  const itemsBySection = new Map();
  for (const item of items || []) {
    if (!itemsBySection.has(item.section_id)) {
      itemsBySection.set(item.section_id, []);
    }
    itemsBySection.get(item.section_id).push(item);
  }

  return sections.map((section) => ({
    ...section,
    items: itemsBySection.get(section.id) || [],
  }));
}

export async function getSiteSettings() {
  if (!isSupabaseConfigured || !supabase) return {};
  const { data, error } = await supabase
    .from('site_settings')
    .select('key, value, updated_at');

  throwIfError(error);

  const settings = {};
  for (const row of data || []) {
    settings[row.key] = row.value;
  }
  return settings;
}

export async function subscribeNewsletter(email) {
  const client = requireClient();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const { error } = await client
    .from('subscribers')
    .insert({ email: cleanEmail, is_active: true });

  if (error) {
    if (error.code === '23505') {
      return { ok: true, alreadySubscribed: true };
    }
    throwIfError(error);
  }
  return { ok: true, alreadySubscribed: false };
}

export async function submitContactMessage({ name, email, subject, message }) {
  const client = requireClient();
  const payload = {
    name: String(name || '').trim(),
    email: String(email || '').trim().toLowerCase(),
    subject: String(subject || '').trim().slice(0, 200),
    message: String(message || '').trim(),
    is_read: false,
  };

  if (!payload.name || !payload.email || !payload.message) {
    throw new Error('Please fill in your name, email, and message.');
  }

  const { error } = await client.from('contact_messages').insert(payload);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Dashboard
// ----------------------------------------------------------------------------

export async function getDashboardStats() {
  const client = requireClient();
  const [
    publishedRes,
    draftRes,
    pendingCommentsRes,
    adsRes,
    unreadMessagesRes,
    subscribersRes,
  ] = await Promise.all([
    client
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published'),
    client
      .from('posts')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'draft'),
    client
      .from('comments')
      .select('id', { count: 'exact', head: true })
      .eq('is_approved', false),
    client
      .from('ads')
      .select('id, is_active, starts_at, ends_at')
      .eq('is_active', true),
    client
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false),
    client
      .from('subscribers')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true),
  ]);

  throwIfError(publishedRes.error);
  throwIfError(draftRes.error);
  throwIfError(pendingCommentsRes.error);
  throwIfError(adsRes.error);
  throwIfError(unreadMessagesRes.error);
  throwIfError(subscribersRes.error);

  const nowMs = Date.now();
  const activeAds = (adsRes.data || []).filter((ad) =>
    isAdInSchedule(ad, nowMs)
  ).length;

  return {
    publishedPosts: publishedRes.count || 0,
    draftPosts: draftRes.count || 0,
    pendingComments: pendingCommentsRes.count || 0,
    activeAds,
    unreadMessages: unreadMessagesRes.count || 0,
    totalSubscribers: subscribersRes.count || 0,
  };
}

// ----------------------------------------------------------------------------
// Admin Posts & Tags Sync
// ----------------------------------------------------------------------------

export async function getAdminPosts({
  status = 'all',
  search = '',
  page = 1,
  pageSize = 20,
} = {}) {
  const client = requireClient();
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(100, Math.max(1, Number(pageSize) || 20));
  const from = (safePage - 1) * safePageSize;
  const to = from + safePageSize - 1;

  let query = client
    .from('posts')
    .select(PUBLIC_POST_LIST_COLUMNS, { count: 'exact' });

  if (status === 'published' || status === 'draft') {
    query = query.eq('status', status);
  }

  const trimmedSearch = String(search || '').trim().slice(0, 120);
  if (trimmedSearch) {
    query = query.ilike('title', `%${escapeLikePattern(trimmedSearch)}%`);
  }

  const { data, error, count } = await query
    .order('updated_at', { ascending: false })
    .range(from, to);

  throwIfError(error);
  const total = count || 0;

  return {
    posts: (data || []).map(normalizePost),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  };
}

export async function getAdminPostById(id) {
  if (!id) return null;
  const client = requireClient();
  const { data, error } = await client
    .from('posts')
    .select(PUBLIC_POST_COLUMNS)
    .eq('id', id)
    .maybeSingle();

  throwIfError(error);
  return normalizePost(data);
}

export async function syncPostTags(postId, tagNames = []) {
  const client = requireClient();
  const cleanNames = Array.from(
    new Set(
      (tagNames || [])
        .map((name) => String(name || '').trim())
        .filter(Boolean)
    )
  );

  const { error: deleteError } = await client
    .from('post_tags')
    .delete()
    .eq('post_id', postId);

  throwIfError(deleteError);
  if (cleanNames.length === 0) return [];

  const tagIds = [];
  for (const name of cleanNames) {
    const tagSlug = slugify(name);
    if (!tagSlug) continue;

    const { data: existing, error: fetchError } = await client
      .from('tags')
      .select('id, name, slug')
      .eq('slug', tagSlug)
      .maybeSingle();

    throwIfError(fetchError);

    if (existing) {
      tagIds.push(existing.id);
    } else {
      const { data: created, error: createError } = await client
        .from('tags')
        .insert({ name, slug: tagSlug })
        .select('id')
        .single();

      throwIfError(createError);
      tagIds.push(created.id);
    }
  }

  if (tagIds.length > 0) {
    const rows = tagIds.map((tag_id) => ({ post_id: postId, tag_id }));
    const { error: insertError } = await client.from('post_tags').insert(rows);
    throwIfError(insertError);
  }

  return tagIds;
}

export async function createPost(postInput) {
  const client = requireClient();
  const contentFormat = postInput.content_format === 'html' ? 'html' : 'markdown';
  const status = postInput.status === 'published' ? 'published' : 'draft';
  const content = String(postInput.content || '');
  const title = String(postInput.title || '').trim();
  const slug = slugify(postInput.slug || title);

  const row = {
    author_id: postInput.author_id || null,
    category_id: postInput.category_id || null,
    title,
    slug,
    excerpt: String(postInput.excerpt || '').trim(),
    content,
    content_format: contentFormat,
    cover_url: postInput.cover_url ? String(postInput.cover_url).trim() : null,
    status,
    is_featured: Boolean(postInput.is_featured),
    reading_time:
      Number(postInput.reading_time) > 0
        ? Math.floor(Number(postInput.reading_time))
        : estimateReadingTime(content, contentFormat),
    published_at:
      status === 'published'
        ? postInput.published_at || new Date().toISOString()
        : null,
  };

  const { data, error } = await client
    .from('posts')
    .insert(row)
    .select('id')
    .single();

  throwIfError(error);

  if (Array.isArray(postInput.tagNames)) {
    await syncPostTags(data.id, postInput.tagNames);
  }

  return getAdminPostById(data.id);
}

export async function updatePost(id, postInput) {
  const client = requireClient();
  const contentFormat = postInput.content_format === 'html' ? 'html' : 'markdown';
  const status = postInput.status === 'published' ? 'published' : 'draft';
  const content = String(postInput.content || '');
  const title = String(postInput.title || '').trim();
  const slug = slugify(postInput.slug || title);

  const row = {
    category_id: postInput.category_id || null,
    title,
    slug,
    excerpt: String(postInput.excerpt || '').trim(),
    content,
    content_format: contentFormat,
    cover_url: postInput.cover_url ? String(postInput.cover_url).trim() : null,
    status,
    is_featured: Boolean(postInput.is_featured),
    reading_time:
      Number(postInput.reading_time) > 0
        ? Math.floor(Number(postInput.reading_time))
        : estimateReadingTime(content, contentFormat),
  };

  if (status === 'published') {
    row.published_at = postInput.published_at || new Date().toISOString();
  } else if (postInput.published_at !== undefined) {
    row.published_at = postInput.published_at;
  }

  const { error } = await client.from('posts').update(row).eq('id', id);
  throwIfError(error);

  if (Array.isArray(postInput.tagNames)) {
    await syncPostTags(id, postInput.tagNames);
  }

  return getAdminPostById(id);
}

export async function setPostStatus(id, status, currentPublishedAt = null) {
  const client = requireClient();
  const nextStatus = status === 'published' ? 'published' : 'draft';
  const updates = { status: nextStatus };

  if (nextStatus === 'published' && !currentPublishedAt) {
    updates.published_at = new Date().toISOString();
  }

  const { data, error } = await client
    .from('posts')
    .update(updates)
    .eq('id', id)
    .select(PUBLIC_POST_LIST_COLUMNS)
    .single();

  throwIfError(error);
  return normalizePost(data);
}

export async function deletePost(id) {
  const client = requireClient();
  const { error } = await client.from('posts').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Categories & Tags
// ----------------------------------------------------------------------------

export async function createCategory({ name, slug, description = '' }) {
  const client = requireClient();
  const cleanName = String(name || '').trim();
  const cleanSlug = slugify(slug || cleanName);

  const { data, error } = await client
    .from('categories')
    .insert({
      name: cleanName,
      slug: cleanSlug,
      description: String(description || '').trim(),
    })
    .select('id, name, slug, description, created_at')
    .single();

  throwIfError(error);
  return data;
}

export async function updateCategory(id, { name, slug, description = '' }) {
  const client = requireClient();
  const cleanName = String(name || '').trim();
  const cleanSlug = slugify(slug || cleanName);

  const { data, error } = await client
    .from('categories')
    .update({
      name: cleanName,
      slug: cleanSlug,
      description: String(description || '').trim(),
    })
    .eq('id', id)
    .select('id, name, slug, description, created_at')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteCategory(id) {
  const client = requireClient();
  const { error } = await client.from('categories').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

export async function createTag({ name, slug }) {
  const client = requireClient();
  const cleanName = String(name || '').trim();
  const cleanSlug = slugify(slug || cleanName);

  const { data, error } = await client
    .from('tags')
    .insert({ name: cleanName, slug: cleanSlug })
    .select('id, name, slug')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteTag(id) {
  const client = requireClient();
  const { error } = await client.from('tags').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Comments
// ----------------------------------------------------------------------------

export async function getAdminComments(filter = 'pending') {
  const client = requireClient();
  let query = client
    .from('comments')
    .select(ADMIN_COMMENT_COLUMNS)
    .order('created_at', { ascending: false });

  if (filter === 'pending') {
    query = query.eq('is_approved', false);
  } else if (filter === 'approved') {
    query = query.eq('is_approved', true);
  }

  const { data, error } = await query;
  throwIfError(error);
  return data || [];
}

export async function approveComment(id, isApproved = true) {
  const client = requireClient();
  const { data, error } = await client
    .from('comments')
    .update({ is_approved: Boolean(isApproved) })
    .eq('id', id)
    .select(ADMIN_COMMENT_COLUMNS)
    .single();

  throwIfError(error);
  return data;
}

export async function deleteComment(id) {
  const client = requireClient();
  const { error } = await client.from('comments').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Ads
// ----------------------------------------------------------------------------

export async function getAdminAds() {
  const client = requireClient();
  const { data, error } = await client
    .from('ads')
    .select(AD_COLUMNS)
    .order('slot', { ascending: true })
    .order('position', { ascending: true });

  throwIfError(error);
  return data || [];
}

function normalizeAdPayload(input) {
  const adType = input.ad_type === 'script' ? 'script' : 'image';
  return {
    name: String(input.name || '').trim(),
    slot: input.slot,
    ad_type: adType,
    image_url:
      adType === 'image' && input.image_url
        ? String(input.image_url).trim()
        : null,
    link_url:
      adType === 'image' && input.link_url
        ? String(input.link_url).trim()
        : null,
    script_code:
      adType === 'script' && input.script_code
        ? String(input.script_code)
        : null,
    width: input.width ? Number(input.width) : null,
    height: input.height ? Number(input.height) : null,
    position: Number.isFinite(Number(input.position))
      ? Number(input.position)
      : 0,
    is_active: Boolean(input.is_active),
    starts_at: input.starts_at || null,
    ends_at: input.ends_at || null,
  };
}

export async function createAd(input) {
  const client = requireClient();
  const payload = normalizeAdPayload(input);
  const { data, error } = await client
    .from('ads')
    .insert(payload)
    .select(AD_COLUMNS)
    .single();

  throwIfError(error);
  return data;
}

export async function updateAd(id, input) {
  const client = requireClient();
  const payload = normalizeAdPayload(input);
  const { data, error } = await client
    .from('ads')
    .update(payload)
    .eq('id', id)
    .select(AD_COLUMNS)
    .single();

  throwIfError(error);
  return data;
}

export async function deleteAd(id) {
  const client = requireClient();
  const { error } = await client.from('ads').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Media (via Cloudflare Worker /api/upload + Supabase media table)
// ----------------------------------------------------------------------------

export async function getMediaList() {
  const client = requireClient();
  const { data, error } = await client
    .from('media')
    .select(
      'id, uploaded_by, object_key, public_url, file_name, mime_type, size_bytes, alt_text, created_at'
    )
    .order('created_at', { ascending: false });

  throwIfError(error);
  return data || [];
}

export async function uploadMediaFile(file, altText = '') {
  if (!file) {
    throw new Error('Please choose a file to upload.');
  }
  const token = await getAccessToken();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('alt_text', String(altText || '').trim());

  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      payload.error ||
        'File upload failed. Make sure the Cloudflare Worker /api/upload route is deployed.'
    );
  }
  return payload;
}

export async function deleteMediaFile(id) {
  if (!id) throw new Error('Missing media ID.');
  const token = await getAccessToken();

  const response = await fetch(`/api/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'Failed to delete media file.');
  }
  return payload;
}

export async function updateMediaAltText(id, altText) {
  const client = requireClient();
  const { data, error } = await client
    .from('media')
    .update({ alt_text: String(altText || '').trim() })
    .eq('id', id)
    .select(
      'id, uploaded_by, object_key, public_url, file_name, mime_type, size_bytes, alt_text, created_at'
    )
    .single();

  throwIfError(error);
  return data;
}

// ----------------------------------------------------------------------------
// Admin CV
// ----------------------------------------------------------------------------

export async function getAdminCv() {
  const client = requireClient();
  const [sectionsRes, itemsRes] = await Promise.all([
    client
      .from('cv_sections')
      .select('id, key, title, icon, position, is_visible')
      .order('position', { ascending: true }),
    client
      .from('cv_items')
      .select('id, section_id, label, value, subtitle, url, position')
      .order('position', { ascending: true }),
  ]);

  throwIfError(sectionsRes.error);
  throwIfError(itemsRes.error);

  const itemsBySection = new Map();
  for (const item of itemsRes.data || []) {
    if (!itemsBySection.has(item.section_id)) {
      itemsBySection.set(item.section_id, []);
    }
    itemsBySection.get(item.section_id).push(item);
  }

  return (sectionsRes.data || []).map((section) => ({
    ...section,
    items: itemsBySection.get(section.id) || [],
  }));
}

export async function createCvSection({
  key,
  title,
  icon = '',
  position = 0,
  is_visible = true,
}) {
  const client = requireClient();
  const { data, error } = await client
    .from('cv_sections')
    .insert({
      key: slugify(key || title),
      title: String(title || '').trim(),
      icon: String(icon || '').trim(),
      position: Number(position) || 0,
      is_visible: Boolean(is_visible),
    })
    .select('id, key, title, icon, position, is_visible')
    .single();

  throwIfError(error);
  return data;
}

export async function updateCvSection(id, updates) {
  const client = requireClient();
  const payload = {
    key: slugify(updates.key || updates.title),
    title: String(updates.title || '').trim(),
    icon: String(updates.icon || '').trim(),
    position: Number(updates.position) || 0,
    is_visible: Boolean(updates.is_visible),
  };

  const { data, error } = await client
    .from('cv_sections')
    .update(payload)
    .eq('id', id)
    .select('id, key, title, icon, position, is_visible')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteCvSection(id) {
  const client = requireClient();
  const { error } = await client.from('cv_sections').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

export async function createCvItem({
  section_id,
  label,
  value = '',
  subtitle = '',
  url = '',
  position = 0,
}) {
  const client = requireClient();
  const { data, error } = await client
    .from('cv_items')
    .insert({
      section_id,
      label: String(label || '').trim(),
      value: String(value || '').trim(),
      subtitle: String(subtitle || '').trim(),
      url: url ? String(url).trim() : null,
      position: Number(position) || 0,
    })
    .select('id, section_id, label, value, subtitle, url, position')
    .single();

  throwIfError(error);
  return data;
}

export async function updateCvItem(id, updates) {
  const client = requireClient();
  const payload = {
    section_id: updates.section_id,
    label: String(updates.label || '').trim(),
    value: String(updates.value || '').trim(),
    subtitle: String(updates.subtitle || '').trim(),
    url: updates.url ? String(updates.url).trim() : null,
    position: Number(updates.position) || 0,
  };

  const { data, error } = await client
    .from('cv_items')
    .update(payload)
    .eq('id', id)
    .select('id, section_id, label, value, subtitle, url, position')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteCvItem(id) {
  const client = requireClient();
  const { error } = await client.from('cv_items').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

// ----------------------------------------------------------------------------
// Admin Contact Messages, Subscribers & Site Settings
// ----------------------------------------------------------------------------

export async function getContactMessages() {
  const client = requireClient();
  const { data, error } = await client
    .from('contact_messages')
    .select('id, name, email, subject, message, is_read, created_at')
    .order('created_at', { ascending: false });

  throwIfError(error);
  return data || [];
}

export async function markMessageRead(id, isRead = true) {
  const client = requireClient();
  const { data, error } = await client
    .from('contact_messages')
    .update({ is_read: Boolean(isRead) })
    .eq('id', id)
    .select('id, name, email, subject, message, is_read, created_at')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteContactMessage(id) {
  const client = requireClient();
  const { error } = await client.from('contact_messages').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

export async function getSubscribers() {
  const client = requireClient();
  const { data, error } = await client
    .from('subscribers')
    .select('id, email, is_active, created_at')
    .order('created_at', { ascending: false });

  throwIfError(error);
  return data || [];
}

export async function updateSubscriberStatus(id, isActive) {
  const client = requireClient();
  const { data, error } = await client
    .from('subscribers')
    .update({ is_active: Boolean(isActive) })
    .eq('id', id)
    .select('id, email, is_active, created_at')
    .single();

  throwIfError(error);
  return data;
}

export async function deleteSubscriber(id) {
  const client = requireClient();
  const { error } = await client.from('subscribers').delete().eq('id', id);
  throwIfError(error);
  return { ok: true };
}

export async function upsertSiteSetting(key, value) {
  const client = requireClient();
  const cleanKey = String(key || '').trim();
  if (!cleanKey) throw new Error('Setting key is required.');

  const { data, error } = await client
    .from('site_settings')
    .upsert({ key: cleanKey, value }, { onConflict: 'key' })
    .select('key, value, updated_at')
    .single();

  throwIfError(error);
  return data;
}
