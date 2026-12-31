-- ============================================================
-- OXAR ALUMNI PORTAL — COMPLETE SUPABASE SETUP SQL
-- Run this entire script in Supabase SQL Editor
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. PROFILES (extends Supabase auth.users)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name      TEXT,
  middle_name     TEXT,
  last_name       TEXT,
  full_name       TEXT,
  gender          TEXT,
  email           TEXT UNIQUE,
  phone           TEXT,
  stream          TEXT,
  sub_stream      TEXT,
  batch           TEXT,
  section         TEXT,
  student_id      TEXT,
  highest_education TEXT,

  -- Detailed Education Breakdown
  bachelors_college TEXT,
  bachelors_degree  TEXT,
  bachelors_major   TEXT,

  masters_college   TEXT,
  masters_degree    TEXT,
  masters_major     TEXT,

  doctorate_college TEXT,
  doctorate_degree  TEXT,
  doctorate_major   TEXT,

  -- Quick display fallback columns
  college         TEXT,
  degree          TEXT,
  major           TEXT,

  -- Links & Career
  city            TEXT,
  country         TEXT,
  linkedin_url    TEXT,
  website_url     TEXT,
  avatar_url      TEXT,
  bio             TEXT,
  company         TEXT,
  job_title       TEXT,
  is_admin        BOOLEAN DEFAULT FALSE,
  approved        BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" ON profiles
  FOR SELECT USING (TRUE);

CREATE POLICY "Users can insert their own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Auto-create profile on new user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- ────────────────────────────────────────────────────────────
-- 2. EVENTS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT,
  event_date  TIMESTAMPTZ,
  location    TEXT,
  image_url   TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view events" ON events
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can insert events" ON events
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

CREATE POLICY "Only admins can update events" ON events
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

CREATE POLICY "Only admins can delete events" ON events
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 3. NEWS / STORIES
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS news (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  category      TEXT DEFAULT 'Reunion',
  content       TEXT,
  excerpt       TEXT,
  thumbnail_url TEXT,
  pdf_url       TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE news ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view news" ON news
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage news" ON news
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 4. GALLERY / MEMORIES
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gallery (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title      TEXT,
  image_url  TEXT NOT NULL,
  category   TEXT DEFAULT 'Reunion',
  year       TEXT,
  section    TEXT DEFAULT 'recent',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE gallery ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view gallery" ON gallery
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage gallery" ON gallery
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 5. QUERIES (Contact / Support)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS queries (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE,
  subject    TEXT NOT NULL,
  message    TEXT NOT NULL,
  reply      TEXT,
  status     TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE queries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own queries" ON queries
  FOR SELECT USING (auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

CREATE POLICY "Logged-in users can submit queries" ON queries
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins can reply to queries" ON queries
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 6. COUNCIL MEMBERS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS council_members (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  designation   TEXT,
  batch         TEXT,
  photo_url     TEXT,
  serial_number INTEGER,
  phone         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE council_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view council members" ON council_members
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage council members" ON council_members
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 7. BATCH COORDINATORS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS batch_coordinators (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  batch      TEXT,
  email      TEXT,
  whatsapp   TEXT,
  linkedin   TEXT,
  photo_url  TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE batch_coordinators ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view batch coordinators" ON batch_coordinators
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage batch coordinators" ON batch_coordinators
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 8. SCHOLARSHIPS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scholarships (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  description TEXT,
  eligibility TEXT,
  amount      TEXT,
  deadline    TEXT,
  apply_url   TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE scholarships ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view scholarships" ON scholarships
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage scholarships" ON scholarships
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 9. DISTINGUISHED ALUMNI
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS distinguished_alumni (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  batch        TEXT,
  company      TEXT,
  role         TEXT,
  achievements TEXT,
  photo_url    TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE distinguished_alumni ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view distinguished alumni" ON distinguished_alumni
  FOR SELECT USING (TRUE);

CREATE POLICY "Only admins can manage distinguished alumni" ON distinguished_alumni
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );


-- ────────────────────────────────────────────────────────────
-- 10. SOCIAL POSTS (Social Feed)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content    TEXT,
  image_url  TEXT,
  likes      INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved alumni can view posts" ON posts
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND approved = TRUE)
  );

CREATE POLICY "Approved alumni can create posts" ON posts
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND approved = TRUE)
  );

CREATE POLICY "Users can delete their own posts" ON posts
  FOR DELETE USING (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 11. BUSINESSES (Business Directory)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS businesses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  category    TEXT,
  description TEXT,
  website     TEXT,
  location    TEXT,
  logo_url    TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved alumni can view businesses" ON businesses
  FOR SELECT USING (TRUE);

CREATE POLICY "Approved alumni can list their business" ON businesses
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND approved = TRUE)
  );

CREATE POLICY "Users can update their own business" ON businesses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own business" ON businesses
  FOR DELETE USING (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 12. JOBS (Careers Board)
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  company      TEXT,
  location     TEXT,
  description  TEXT,
  apply_url    TEXT,
  job_type     TEXT DEFAULT 'Full-Time',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view jobs" ON jobs
  FOR SELECT USING (TRUE);

CREATE POLICY "Approved alumni can post jobs" ON jobs
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND approved = TRUE)
  );

CREATE POLICY "Users can manage their own job posts" ON jobs
  FOR ALL USING (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 13. RESUME REVIEWS
-- ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS resume_reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES profiles(id) ON DELETE CASCADE,
  resume_url  TEXT,
  feedback    TEXT,
  reviewer_id UUID REFERENCES profiles(id),
  status      TEXT DEFAULT 'pending',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE resume_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own resume reviews" ON resume_reviews
  FOR SELECT USING (auth.uid() = user_id OR auth.uid() = reviewer_id);

CREATE POLICY "Approved alumni can submit resume for review" ON resume_reviews
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND approved = TRUE)
  );

CREATE POLICY "Reviewers can update reviews" ON resume_reviews
  FOR UPDATE USING (auth.uid() = reviewer_id);


-- ────────────────────────────────────────────────────────────
-- 14. STORAGE BUCKETS
-- ────────────────────────────────────────────────────────────

-- Bucket for all media uploads (admin gallery, event images, news thumbnails, etc.)
INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Bucket for user profile avatars / join page photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: anyone can read, logged-in users can upload
CREATE POLICY "Public read gallery" ON storage.objects
  FOR SELECT USING (bucket_id = 'gallery');

CREATE POLICY "Authenticated users can upload to gallery" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'gallery' AND auth.role() = 'authenticated');

CREATE POLICY "Public read avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can upload avatars" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');


-- ────────────────────────────────────────────────────────────
-- DONE! Your database is ready.
-- ────────────────────────────────────────────────────────────
