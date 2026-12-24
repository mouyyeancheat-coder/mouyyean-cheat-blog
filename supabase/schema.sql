-- ============================================================================
-- Mouyyean Cheat Blog — Complete Supabase Schema, RLS Policies & Seed Data
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. TABLES

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  avatar_url text,
  bio text NOT NULL DEFAULT '',
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_name_not_empty CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT categories_slug_not_empty CHECK (char_length(btrim(slug)) > 0)
);

CREATE TABLE IF NOT EXISTS public.tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  CONSTRAINT tags_name_not_empty CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT tags_slug_not_empty CHECK (char_length(btrim(slug)) > 0)
);

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  content_format text NOT NULL DEFAULT 'markdown',
  cover_url text,
  status text NOT NULL DEFAULT 'draft',
  is_featured boolean NOT NULL DEFAULT false,
  views bigint NOT NULL DEFAULT 0,
  reading_time integer NOT NULL DEFAULT 1,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT posts_title_not_empty CHECK (char_length(btrim(title)) > 0),
  CONSTRAINT posts_slug_not_empty CHECK (char_length(btrim(slug)) > 0),
  CONSTRAINT posts_content_format_check CHECK (content_format IN ('markdown', 'html')),
  CONSTRAINT posts_status_check CHECK (status IN ('draft', 'published')),
  CONSTRAINT posts_views_non_negative CHECK (views >= 0),
  CONSTRAINT posts_reading_time_positive CHECK (reading_time >= 1)
);

CREATE TABLE IF NOT EXISTS public.post_tags (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  author_email text NOT NULL,
  content text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT comments_author_name_len CHECK (char_length(btrim(author_name)) BETWEEN 1 AND 120),
  CONSTRAINT comments_author_email_len CHECK (char_length(btrim(author_email)) BETWEEN 3 AND 254),
  CONSTRAINT comments_content_len CHECK (char_length(btrim(content)) BETWEEN 1 AND 5000)
);

CREATE TABLE IF NOT EXISTS public.ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slot text NOT NULL,
  ad_type text NOT NULL,
  image_url text,
  link_url text,
  script_code text,
  width integer,
  height integer,
  position integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  ends_at timestamptz,
  impressions bigint NOT NULL DEFAULT 0,
  clicks bigint NOT NULL DEFAULT 0,
  CONSTRAINT ads_name_not_empty CHECK (char_length(btrim(name)) > 0),
  CONSTRAINT ads_slot_check CHECK (slot IN ('header', 'sidebar_top', 'sidebar_bottom', 'in_article', 'below_post', 'footer')),
  CONSTRAINT ads_type_check CHECK (ad_type IN ('image', 'script')),
  CONSTRAINT ads_date_range_check CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at),
  CONSTRAINT ads_width_positive CHECK (width IS NULL OR width > 0),
  CONSTRAINT ads_height_positive CHECK (height IS NULL OR height > 0),
  CONSTRAINT ads_impressions_non_negative CHECK (impressions >= 0),
  CONSTRAINT ads_clicks_non_negative CHECK (clicks >= 0)
);

CREATE TABLE IF NOT EXISTS public.media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  object_key text NOT NULL UNIQUE,
  public_url text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  alt_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT media_size_non_negative CHECK (size_bytes >= 0)
);

CREATE TABLE IF NOT EXISTS public.cv_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  title text NOT NULL,
  icon text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  CONSTRAINT cv_sections_key_not_empty CHECK (char_length(btrim(key)) > 0),
  CONSTRAINT cv_sections_title_not_empty CHECK (char_length(btrim(title)) > 0)
);

CREATE TABLE IF NOT EXISTS public.cv_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.cv_sections(id) ON DELETE CASCADE,
  label text NOT NULL,
  value text NOT NULL DEFAULT '',
  subtitle text NOT NULL DEFAULT '',
  url text,
  position integer NOT NULL DEFAULT 0,
  CONSTRAINT cv_items_label_not_empty CHECK (char_length(btrim(label)) > 0)
);

CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subscribers_email_len CHECK (char_length(btrim(email)) BETWEEN 3 AND 254)
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL DEFAULT '',
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contact_messages_name_len CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  CONSTRAINT contact_messages_email_len CHECK (char_length(btrim(email)) BETWEEN 3 AND 254),
  CONSTRAINT contact_messages_subject_len CHECK (char_length(subject) <= 200),
  CONSTRAINT contact_messages_message_len CHECK (char_length(btrim(message)) BETWEEN 1 AND 5000)
);

-- 2. INDEXES

CREATE INDEX IF NOT EXISTS idx_posts_status_published_at ON public.posts (status, published_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_id ON public.posts (category_id);
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON public.posts (author_id);
CREATE INDEX IF NOT EXISTS idx_posts_featured ON public.posts (is_featured, published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_post_tags_tag_id ON public.post_tags (tag_id);
CREATE INDEX IF NOT EXISTS idx_comments_post_approved_created ON public.comments (post_id, is_approved, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON public.comments (parent_id);
CREATE INDEX IF NOT EXISTS idx_ads_slot_active_position ON public.ads (slot, is_active, position ASC);
CREATE INDEX IF NOT EXISTS idx_media_created_at ON public.media (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cv_sections_position ON public.cv_sections (position ASC);
CREATE INDEX IF NOT EXISTS idx_cv_items_section_position ON public.cv_items (section_id, position ASC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_subscribers_email_lower ON public.subscribers (lower(email));
CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON public.contact_messages (is_read, created_at DESC);

-- 3. FUNCTIONS & TRIGGERS

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_set_updated_at ON public.posts;
CREATE TRIGGER trg_posts_set_updated_at
  BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_set_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_set_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, bio, is_admin)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.raw_user_meta_data->>'avatar_url',
    '',
    false
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.increment_post_views(target_post_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.posts SET views = views + 1 WHERE id = target_post_id AND status = 'published';
$$;

REVOKE ALL ON FUNCTION public.increment_post_views(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_post_views(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_ad_impressions(target_ad_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.ads
  SET impressions = impressions + 1
  WHERE id = target_ad_id
    AND is_active = true
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now());
$$;

REVOKE ALL ON FUNCTION public.increment_ad_impressions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_ad_impressions(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.increment_ad_clicks(target_ad_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  UPDATE public.ads
  SET clicks = clicks + 1
  WHERE id = target_ad_id
    AND is_active = true
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at >= now());
$$;

REVOKE ALL ON FUNCTION public.increment_ad_clicks(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_ad_clicks(uuid) TO anon, authenticated;

-- Hide commenter emails from anon
REVOKE SELECT ON public.comments FROM anon;
GRANT SELECT (id, post_id, parent_id, author_name, content, is_approved, created_at) ON public.comments TO anon;

-- 4. ENABLE RLS ON EVERY TABLE

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cv_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cv_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "profiles_admin_insert" ON public.profiles;
CREATE POLICY "profiles_admin_insert" ON public.profiles FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "profiles_admin_delete" ON public.profiles;
CREATE POLICY "profiles_admin_delete" ON public.profiles FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "categories_public_select" ON public.categories;
CREATE POLICY "categories_public_select" ON public.categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert" ON public.categories FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update" ON public.categories FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete" ON public.categories FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "tags_public_select" ON public.tags;
CREATE POLICY "tags_public_select" ON public.tags FOR SELECT USING (true);
DROP POLICY IF EXISTS "tags_admin_insert" ON public.tags;
CREATE POLICY "tags_admin_insert" ON public.tags FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "tags_admin_update" ON public.tags;
CREATE POLICY "tags_admin_update" ON public.tags FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "tags_admin_delete" ON public.tags;
CREATE POLICY "tags_admin_delete" ON public.tags FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "posts_public_select_published" ON public.posts;
CREATE POLICY "posts_public_select_published" ON public.posts FOR SELECT USING (status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS "posts_admin_insert" ON public.posts;
CREATE POLICY "posts_admin_insert" ON public.posts FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "posts_admin_update" ON public.posts;
CREATE POLICY "posts_admin_update" ON public.posts FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "posts_admin_delete" ON public.posts;
CREATE POLICY "posts_admin_delete" ON public.posts FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "post_tags_public_select" ON public.post_tags;
CREATE POLICY "post_tags_public_select" ON public.post_tags FOR SELECT
  USING (public.is_admin() OR EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_tags.post_id AND p.status = 'published'));
DROP POLICY IF EXISTS "post_tags_admin_insert" ON public.post_tags;
CREATE POLICY "post_tags_admin_insert" ON public.post_tags FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "post_tags_admin_update" ON public.post_tags;
CREATE POLICY "post_tags_admin_update" ON public.post_tags FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "post_tags_admin_delete" ON public.post_tags;
CREATE POLICY "post_tags_admin_delete" ON public.post_tags FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "comments_public_select_approved" ON public.comments;
CREATE POLICY "comments_public_select_approved" ON public.comments FOR SELECT USING (is_approved = true OR public.is_admin());
DROP POLICY IF EXISTS "comments_public_insert_unapproved" ON public.comments;
CREATE POLICY "comments_public_insert_unapproved" ON public.comments FOR INSERT TO anon, authenticated
  WITH CHECK (
    (
      is_approved = false
      AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = comments.post_id AND p.status = 'published')
      AND (
        parent_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.comments parent_c
          WHERE parent_c.id = comments.parent_id AND parent_c.post_id = comments.post_id AND parent_c.is_approved = true
        )
      )
    )
    OR public.is_admin()
  );
DROP POLICY IF EXISTS "comments_admin_update" ON public.comments;
CREATE POLICY "comments_admin_update" ON public.comments FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "comments_admin_delete" ON public.comments;
CREATE POLICY "comments_admin_delete" ON public.comments FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "ads_public_select_active" ON public.ads;
CREATE POLICY "ads_public_select_active" ON public.ads FOR SELECT
  USING ((is_active = true AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at >= now())) OR public.is_admin());
DROP POLICY IF EXISTS "ads_admin_insert" ON public.ads;
CREATE POLICY "ads_admin_insert" ON public.ads FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "ads_admin_update" ON public.ads;
CREATE POLICY "ads_admin_update" ON public.ads FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "ads_admin_delete" ON public.ads;
CREATE POLICY "ads_admin_delete" ON public.ads FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "media_admin_select" ON public.media;
CREATE POLICY "media_admin_select" ON public.media FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "media_admin_insert" ON public.media;
CREATE POLICY "media_admin_insert" ON public.media FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "media_admin_update" ON public.media;
CREATE POLICY "media_admin_update" ON public.media FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "media_admin_delete" ON public.media;
CREATE POLICY "media_admin_delete" ON public.media FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "cv_sections_public_select" ON public.cv_sections;
CREATE POLICY "cv_sections_public_select" ON public.cv_sections FOR SELECT USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "cv_sections_admin_insert" ON public.cv_sections;
CREATE POLICY "cv_sections_admin_insert" ON public.cv_sections FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "cv_sections_admin_update" ON public.cv_sections;
CREATE POLICY "cv_sections_admin_update" ON public.cv_sections FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "cv_sections_admin_delete" ON public.cv_sections;
CREATE POLICY "cv_sections_admin_delete" ON public.cv_sections FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "cv_items_public_select" ON public.cv_items;
CREATE POLICY "cv_items_public_select" ON public.cv_items FOR SELECT
  USING (public.is_admin() OR EXISTS (SELECT 1 FROM public.cv_sections s WHERE s.id = cv_items.section_id AND s.is_visible = true));
DROP POLICY IF EXISTS "cv_items_admin_insert" ON public.cv_items;
CREATE POLICY "cv_items_admin_insert" ON public.cv_items FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "cv_items_admin_update" ON public.cv_items;
CREATE POLICY "cv_items_admin_update" ON public.cv_items FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "cv_items_admin_delete" ON public.cv_items;
CREATE POLICY "cv_items_admin_delete" ON public.cv_items FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "site_settings_public_select" ON public.site_settings;
CREATE POLICY "site_settings_public_select" ON public.site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "site_settings_admin_insert" ON public.site_settings;
CREATE POLICY "site_settings_admin_insert" ON public.site_settings FOR INSERT WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "site_settings_admin_update" ON public.site_settings;
CREATE POLICY "site_settings_admin_update" ON public.site_settings FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "site_settings_admin_delete" ON public.site_settings;
CREATE POLICY "site_settings_admin_delete" ON public.site_settings FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "subscribers_admin_select" ON public.subscribers;
CREATE POLICY "subscribers_admin_select" ON public.subscribers FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "subscribers_public_insert" ON public.subscribers;
CREATE POLICY "subscribers_public_insert" ON public.subscribers FOR INSERT TO anon, authenticated WITH CHECK (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "subscribers_admin_update" ON public.subscribers;
CREATE POLICY "subscribers_admin_update" ON public.subscribers FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "subscribers_admin_delete" ON public.subscribers;
CREATE POLICY "subscribers_admin_delete" ON public.subscribers FOR DELETE USING (public.is_admin());

DROP POLICY IF EXISTS "contact_messages_admin_select" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_select" ON public.contact_messages FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "contact_messages_public_insert" ON public.contact_messages;
CREATE POLICY "contact_messages_public_insert" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (is_read = false OR public.is_admin());
DROP POLICY IF EXISTS "contact_messages_admin_update" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_update" ON public.contact_messages FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "contact_messages_admin_delete" ON public.contact_messages;
CREATE POLICY "contact_messages_admin_delete" ON public.contact_messages FOR DELETE USING (public.is_admin());

-- 6. SEED CATEGORIES

INSERT INTO public.categories (name, slug, description)
VALUES
  ('Web Development', 'web-development', 'Frontend, backend, APIs, and modern web architecture.'),
  ('JavaScript & React', 'javascript-react', 'Practical guides, patterns, and debugging tips for JS and React.'),
  ('Databases & SQL', 'databases-sql', 'PostgreSQL, schema design, indexing, and query tuning.'),
  ('DevOps & Cloud', 'devops-cloud', 'Cloudflare Workers, R2 storage, deployment workflows, and reliability.'),
  ('Work Notes', 'work-notes', 'Real engineering problems encountered on the job and how I solved them.')
ON CONFLICT (slug) DO NOTHING;

-- 7. SEED CV SECTIONS, ITEMS & SITE SETTINGS

INSERT INTO public.cv_sections (key, title, icon, position, is_visible)
VALUES
  ('contact', 'Contact', 'contact', 1, true),
  ('experience', 'Professional Experience', 'briefcase', 2, true),
  ('education', 'Education', 'graduation-cap', 3, true),
  ('skills', 'Skills & Expertise', 'award', 4, true),
  ('languages', 'Languages', 'languages', 5, true)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.cv_items (section_id, label, value, subtitle, url, position)
SELECT s.id, v.label, v.value, v.subtitle, v.url, v.position
FROM (VALUES
  ('contact', 'Phone', '0968400054', '', 'tel:0968400054', 1),
  ('contact', 'Email', 'mouyyeancheat@gmail.com', '', 'mailto:mouyyeancheat@gmail.com', 2),
  ('contact', 'Address', 'St.228, Songkat Boeng Salang, Khan Toul Kouk, Phnom Penh, Cambodia', '', NULL, 3),
  ('contact', 'LinkedIn', 'linkedin.com/in/mouyyean-cheat', '', 'https://linkedin.com/in/mouyyean-cheat', 4),
  ('experience', '2026 – Present', 'Graphic Designer & Content Planner', E'SMKS Standard Co., Ltd.\n• Create high-quality marketing materials and engaging social media content across platforms.\n• Assist with creative content planning and strategic branding campaigns to drive traffic.\n• Support digital marketing activities, researching market trends and analyzing user engagement.', NULL, 1),
  ('experience', 'January 2026 – June 2026', 'Marketing and Communications Member', E'AIESEC in Cambodia (Wat Phnom)\n• Participated in team meetings to plan upcoming marketing strategies and brand position.\n• Designed engaging visual and written content for social media to increase brand visibility on campus.\n• Collaborated with the team to implement promotional campaigns for campus events and workshops.', NULL, 2),
  ('education', 'Present 2026', 'Studying Bachelor''s Degree of Digital Economy', E'National University of Management International Campus\nFocusing on digital business models, e-commerce platforms, data analysis, and creative marketing strategies in the digital era.', NULL, 1),
  ('education', 'Present 2026', 'Studying English', E'Australian Centre for Education\nStrengthening professional communication and academic writing skills.', NULL, 2),
  ('education', '2023', 'Successfully completed and graduated', E'Hunsen S''ang High School\nCompleted high school studies with focus on general education curriculum.', NULL, 3),
  ('skills', 'Tools', 'Microsoft Office · CapCut & Canva', '', NULL, 1),
  ('skills', 'Digital', 'Social Media Management · Content Planning', '', NULL, 2),
  ('skills', 'Soft Skills', 'Communication · Problem Solving & Responsibility · Teamwork · Creativity', '', NULL, 3),
  ('languages', 'Khmer', 'Mother tongue', '', NULL, 1),
  ('languages', 'English', 'B2 Level', '', NULL, 2)
) AS v(section_key, label, value, subtitle, url, position)
JOIN public.cv_sections s ON s.key = v.section_key
WHERE NOT EXISTS (
  SELECT 1
  FROM public.cv_items existing
  WHERE existing.section_id = s.id
    AND existing.label = v.label
    AND existing.value = v.value
);

INSERT INTO public.site_settings (key, value)
VALUES
  ('general', '{"site_title":"Mouyyean Cheat","tagline":"Notes on digital economy, marketing, web development, and practical work.","cv_pdf_url":"/assets/aistudio/Cheat_Mouyyean___CV___Portfolio_f560ab76.pdf"}'::jsonb),
  ('profile', '{"name":"Cheat Mouyyean","role":"Student in Digital Economy","location":"Phnom Penh, Cambodia","email":"mouyyeancheat@gmail.com","bio":"Motivated Digital Economy student with experience in marketing, graphic design, and content planning. Passionate about creating engaging digital content, building brand awareness, and contributing to creative marketing campaigns.","avatar_url":"","github_url":"","linkedin_url":"https://linkedin.com/in/mouyyean-cheat","website_url":""}'::jsonb)
ON CONFLICT (key) DO NOTHING;

