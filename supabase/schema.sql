-- ==============================================================================
-- VERBORA Supabase Database Schema (Unified 3-Table Architecture)
-- Tables: public.leads, public.testimonials, public.courses
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)
-- ==============================================================================

-- 1. Create Unified Leads Table (Demo Bookings + Contact Enquiries)
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  lead_type TEXT NOT NULL DEFAULT 'demo-booking' CHECK (lead_type IN ('demo-booking', 'contact-enquiry', 'comm-gym', 'contest')),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  course TEXT NOT NULL DEFAULT 'General Coaching',
  time_slot TEXT,
  goal TEXT,
  message TEXT,
  source TEXT DEFAULT 'website',
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'scheduled', 'completed', 'cancelled'))
);

-- Safely widen check constraint on existing deployments to support 'comm-gym' and 'contest'
ALTER TABLE public.leads DROP CONSTRAINT IF EXISTS leads_lead_type_check;
ALTER TABLE public.leads
  ADD CONSTRAINT leads_lead_type_check CHECK (lead_type IN ('demo-booking', 'contact-enquiry', 'comm-gym', 'contest'));

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON public.leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON public.leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_lead_type ON public.leads(lead_type);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public anon insert to leads" ON public.leads;
CREATE POLICY "Allow public anon insert to leads"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon and auth manage leads" ON public.leads;
CREATE POLICY "Allow anon and auth manage leads"
  ON public.leads
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);


-- 2. Migrate any existing rows from legacy tables & drop unused/duplicate tables
DO $$
BEGIN
  IF to_regclass('public.contact_messages') IS NOT NULL THEN
    INSERT INTO public.leads (
      id, created_at, lead_type, name, email, phone, course, goal, message, source, status
    )
    SELECT
      c.id,
      c.created_at,
      'contact-enquiry',
      c.name,
      c.email,
      c.phone,
      COALESCE(c.course, 'General Coaching'),
      c.goal,
      c.message,
      'contact-page',
      CASE c.status
        WHEN 'unread' THEN 'new'
        WHEN 'replied' THEN 'contacted'
        WHEN 'read' THEN 'completed'
        WHEN 'archived' THEN 'cancelled'
        ELSE 'new'
      END
    FROM public.contact_messages c
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF to_regclass('public.demo_bookings') IS NOT NULL THEN
    INSERT INTO public.leads (
      id, created_at, lead_type, name, email, phone, course, time_slot, source, notes, status
    )
    SELECT
      b.id,
      b.created_at,
      'demo-booking',
      b.name,
      b.email,
      b.phone,
      b.course,
      b.time_slot,
      b.source,
      b.notes,
      b.status
    FROM public.demo_bookings b
    WHERE NOT (
      b.source = 'direct-enquiry-diagnostic-form'
      AND EXISTS (
        SELECT 1 FROM public.leads l
        WHERE l.lead_type = 'contact-enquiry'
          AND (
            (b.email IS NOT NULL AND l.email IS NOT NULL AND lower(trim(b.email)) = lower(trim(l.email)))
            OR (b.phone IS NOT NULL AND l.phone IS NOT NULL AND regexp_replace(b.phone, '\D', '', 'g') = regexp_replace(l.phone, '\D', '', 'g'))
          )
          AND abs(extract(epoch FROM (b.created_at - l.created_at))) <= 120
      )
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

DROP TABLE IF EXISTS public.demo_bookings CASCADE;
DROP TABLE IF EXISTS public.contact_messages CASCADE;
DROP TABLE IF EXISTS public.newsletter_subscribers CASCADE;


-- 3. Create Testimonials Table
CREATE TABLE IF NOT EXISTS public.testimonials (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  image TEXT NOT NULL,
  video TEXT,
  video_size_bytes BIGINT DEFAULT 0,
  image_size_bytes BIGINT DEFAULT 0,
  text TEXT NOT NULL,
  badge TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_spotlight BOOLEAN NOT NULL DEFAULT false,
  display_order INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_testimonials_display_order ON public.testimonials(display_order);
CREATE INDEX IF NOT EXISTS idx_testimonials_is_active ON public.testimonials(is_active);

ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read testimonials" ON public.testimonials;
CREATE POLICY "Allow public read testimonials"
  ON public.testimonials
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage testimonials" ON public.testimonials;
CREATE POLICY "Allow anon and auth manage testimonials"
  ON public.testimonials
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);


-- 4. Create Courses Table
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  title TEXT NOT NULL,
  tagline TEXT NOT NULL,
  short TEXT NOT NULL,
  summary TEXT NOT NULL,
  cover TEXT,
  cover_size_bytes BIGINT DEFAULT 0,
  banner TEXT,
  banner_size_bytes BIGINT DEFAULT 0,
  video TEXT,
  video_size_bytes BIGINT DEFAULT 0,
  fee_amount NUMERIC NOT NULL DEFAULT 4999,
  discount_percent NUMERIC NOT NULL DEFAULT 0,
  display_order INT DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT true,
  is_upcoming BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS cover TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS cover_size_bytes BIGINT DEFAULT 0;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS banner TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS banner_size_bytes BIGINT DEFAULT 0;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS video TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS video_size_bytes BIGINT DEFAULT 0;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS is_upcoming BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_courses_display_order ON public.courses(display_order);
CREATE INDEX IF NOT EXISTS idx_courses_is_visible ON public.courses(is_visible);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read courses" ON public.courses;
CREATE POLICY "Allow public read courses"
  ON public.courses
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage courses" ON public.courses;
CREATE POLICY "Allow anon and auth manage courses"
  ON public.courses
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Seed the 6 official VERBORA courses (idempotent)
INSERT INTO public.courses (id, title, tagline, short, summary, cover, cover_size_bytes, fee_amount, discount_percent, display_order, is_visible, is_upcoming)
VALUES
  (
    'spoken-english',
    'Spoken English',
    'Speak fluently. Connect naturally.',
    'Speak fluently. Be confident.',
    'Build the confidence to express yourself clearly in everyday conversations, discussions, and new situations.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809123/verbora/courses/spoken-english.png',
    1951266,
    4999,
    20,
    1,
    true,
    false
  ),
  (
    'business-english',
    'Business English',
    'Sound clear. Work confidently.',
    'Excel professionally.',
    'Communicate with clarity at work, from professional emails and meetings to presenting your ideas with confidence.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809124/verbora/courses/business-english.png',
    1772573,
    6999,
    25,
    2,
    true,
    false
  ),
  (
    'public-speaking',
    'Public Speaking',
    'Find your voice. Own the room.',
    'Speak with impact.',
    'Learn to organize your thoughts, speak with presence, and deliver a message that people remember.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809125/verbora/courses/public-speaking.png',
    1959697,
    5999,
    15,
    3,
    true,
    false
  ),
  (
    'interview-preparation',
    'Interview Preparation',
    'Show your strengths. Get ready.',
    'Get Hired.',
    'Practice answering questions, communicating your strengths, and approaching important interviews with greater confidence.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809126/verbora/courses/interview-preparation.png',
    2007908,
    4499,
    20,
    4,
    true,
    false
  ),
  (
    'personality-development',
    'Personality Development',
    'Unlock your potential. Be your best.',
    'Be Your Best.',
    'Develop personal presence, emotional intelligence, body language, and the mindset to succeed in personal and professional life.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809128/verbora/courses/personality-development.png',
    1853331,
    5499,
    30,
    5,
    true,
    false
  ),
  (
    'executive-communication',
    'Executive Communication',
    'Lead conversations. Influence rooms.',
    'Lead with presence.',
    'Master high-stakes stakeholder conversations, strategic persuasion, leadership presence, and crisp executive storytelling.',
    'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809129/verbora/courses/executive-communication.png',
    1499167,
    7999,
    20,
    6,
    true,
    false
  )
ON CONFLICT (id) DO NOTHING;


-- 5. Create Trainer Profile Table (single-row config)
CREATE TABLE IF NOT EXISTS public.trainer_profile (
  id TEXT PRIMARY KEY DEFAULT 'master-trainer',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  hero_kicker TEXT NOT NULL DEFAULT 'Meet Your Master Coach',
  name TEXT NOT NULL DEFAULT 'Bijay Adhikari',
  role_title TEXT NOT NULL DEFAULT 'Founder & Lead Communication Coach at VERBORA',
  quote TEXT NOT NULL DEFAULT 'Fluency isn’t about using complex, difficult words. It’s about calming your mind, organizing your thoughts with clarity, and speaking with unwavering confidence.',
  bio TEXT NOT NULL DEFAULT 'With 12,000+ students coached, Bijay Adhikari has helped engineers, managers, founders, and students break through English anxiety, master executive presence, and unlock their full career potential.',
  photo_url TEXT,
  photo_size_bytes BIGINT DEFAULT 0,
  credential_label TEXT NOT NULL DEFAULT 'Certified TESOL Coach',
  experience_label TEXT NOT NULL DEFAULT '',
  learners_label TEXT NOT NULL DEFAULT '12,000+ Alumni',
  rating_label TEXT NOT NULL DEFAULT '4.8★ Rated',
  story_heading TEXT NOT NULL DEFAULT '“I saw brilliant minds silenced by communication fear.”',
  story_body TEXT NOT NULL DEFAULT '',
  stats JSONB
);

ALTER TABLE public.trainer_profile
  ADD COLUMN IF NOT EXISTS hero_kicker TEXT NOT NULL DEFAULT 'Meet Your Master Coach',
  ADD COLUMN IF NOT EXISTS stats JSONB;

ALTER TABLE public.trainer_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read trainer_profile" ON public.trainer_profile;
CREATE POLICY "Allow public read trainer_profile"
  ON public.trainer_profile
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage trainer_profile" ON public.trainer_profile;
CREATE POLICY "Allow anon and auth manage trainer_profile"
  ON public.trainer_profile
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.trainer_profile (
  id, name, role_title, quote, bio, photo_url, photo_size_bytes,
  credential_label, experience_label, learners_label, rating_label,
  story_heading, story_body
)
VALUES (
  'master-trainer',
  'Bijay Adhikari',
  'Founder & Lead Communication Coach at VERBORA',
  'Fluency isn’t about using complex, difficult words. It’s about calming your mind, organizing your thoughts with clarity, and speaking with unwavering confidence.',
  'With 12,000+ students coached, Bijay Adhikari has helped engineers, managers, founders, and students break through English anxiety, master executive presence, and unlock their full career potential.',
  '/assets/trainer-profile.jpg',
  0,
  'Certified TESOL Coach',
  '',
  '12,000+ Alumni',
  '4.8★ Rated',
  '“I saw brilliant minds silenced by communication fear.”',
  E'Throughout my career coaching professionals across tech, banking, and creative industries, I noticed a heartbreaking pattern: deeply intelligent, hard-working individuals were consistently passed over for promotions, froze in client meetings, or remained quiet in discussions simply because they doubted their English fluency.\n\nTraditional institutes made it worse by treating spoken English like a textbook grammar exam. They forced memorization of tenses and complex vocabulary, which only increased overthinking and hesitation.\n\nI founded VERBORA to rewrite that script. We built a safe, empowering environment where communication is treated as a practical sport—where you speak 80% of the time, receive real-time positive feedback, and build emotional confidence that stays with you for life.'
)
ON CONFLICT (id) DO NOTHING;

-- 6. Create Contest Config & Entries Tables
CREATE TABLE IF NOT EXISTS public.contest_config (
  id TEXT PRIMARY KEY DEFAULT 'active-contest',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  is_active BOOLEAN NOT NULL DEFAULT true,
  badge_text TEXT NOT NULL DEFAULT 'Registrations Open',
  hero_pill_text TEXT NOT NULL DEFAULT 'Join Speech Contest',
  title TEXT NOT NULL DEFAULT 'All-India Spoken English & Confidence Challenge 2026',
  subtitle TEXT NOT NULL DEFAULT 'Put your voice forward, conquer stage hesitation, win exciting prizes, and earn direct mentorship feedback from VERBORA coaches.',
  topic TEXT NOT NULL DEFAULT 'My Biggest Career Turning Point — Speak Clearly for 2 Minutes in English',
  gmeet_url TEXT DEFAULT '',
  start_date TEXT DEFAULT '',
  end_date TEXT DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  deadline_label TEXT NOT NULL DEFAULT 'Limited Seats · Round 1 Closes Soon',
  entry_fee_label TEXT NOT NULL DEFAULT 'Free Entry · Open to All',
  show_prizes BOOLEAN NOT NULL DEFAULT true,
  show_steps BOOLEAN NOT NULL DEFAULT true,
  prizes JSONB,
  steps JSONB,
  rules JSONB
);

ALTER TABLE public.contest_config
  ADD COLUMN IF NOT EXISTS topic TEXT NOT NULL DEFAULT 'My Biggest Career Turning Point — Speak Clearly for 2 Minutes in English',
  ADD COLUMN IF NOT EXISTS gmeet_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS start_date TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS end_date TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS show_prizes BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS show_steps BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.contest_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read contest_config" ON public.contest_config;
CREATE POLICY "Allow public read contest_config"
  ON public.contest_config
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage contest_config" ON public.contest_config;
CREATE POLICY "Allow anon and auth manage contest_config"
  ON public.contest_config
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.contest_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Student / Fresher',
  city_or_role TEXT,
  time_slot TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'registered'
);

ALTER TABLE public.contest_entries
  ADD COLUMN IF NOT EXISTS time_slot TEXT;

ALTER TABLE public.contest_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon insert contest_entries" ON public.contest_entries;
CREATE POLICY "Allow anon insert contest_entries"
  ON public.contest_entries
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon and auth manage contest_entries" ON public.contest_entries;
CREATE POLICY "Allow anon and auth manage contest_entries"
  ON public.contest_entries
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 7. Create Student Rating Images Table (Hero Student Rating Banner Avatars)
CREATE TABLE IF NOT EXISTS public.student_rating_images (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  image_url TEXT NOT NULL,
  image_size_bytes BIGINT DEFAULT 0,
  label TEXT DEFAULT '',
  display_order INT DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_student_rating_images_order
  ON public.student_rating_images(display_order ASC, created_at DESC);

ALTER TABLE public.student_rating_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read student_rating_images" ON public.student_rating_images;
CREATE POLICY "Allow public read student_rating_images"
  ON public.student_rating_images
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage student_rating_images" ON public.student_rating_images;
CREATE POLICY "Allow anon and auth manage student_rating_images"
  ON public.student_rating_images
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- 8. Create Rule-Based Slot Tables (public.slot_rules + public.slot_exceptions)
-- Stores 1 row per recurring/single slot rule instead of 1 row per date (e.g., 5 rules for a full year)
CREATE TABLE IF NOT EXISTS public.slot_rules (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  start_date TEXT NOT NULL,
  end_date TEXT,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  repeat_type TEXT NOT NULL DEFAULT 'once' CHECK (repeat_type IN ('once', 'daily', 'weekdays', 'weekends', 'custom')),
  weekdays INT[] NOT NULL DEFAULT '{}'::INT[],
  label TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_slot_rules_active_dates
  ON public.slot_rules(is_active, start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_slot_rules_time
  ON public.slot_rules(start_time ASC, end_time ASC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_slot_rules_unique_def
  ON public.slot_rules(start_date, COALESCE(end_date, ''), start_time, end_time, repeat_type, weekdays);

ALTER TABLE public.slot_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read slot_rules" ON public.slot_rules;
CREATE POLICY "Allow public read slot_rules"
  ON public.slot_rules
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage slot_rules" ON public.slot_rules;
CREATE POLICY "Allow anon and auth manage slot_rules"
  ON public.slot_rules
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS public.slot_exceptions (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  rule_id TEXT NOT NULL REFERENCES public.slot_rules(id) ON DELETE CASCADE,
  exception_date TEXT NOT NULL,
  UNIQUE (rule_id, exception_date)
);

CREATE INDEX IF NOT EXISTS idx_slot_exceptions_rule_date
  ON public.slot_exceptions(rule_id, exception_date);

ALTER TABLE public.slot_exceptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read slot_exceptions" ON public.slot_exceptions;
CREATE POLICY "Allow public read slot_exceptions"
  ON public.slot_exceptions
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage slot_exceptions" ON public.slot_exceptions;
CREATE POLICY "Allow anon and auth manage slot_exceptions"
  ON public.slot_exceptions
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Migrate any legacy rows from public.booking_slots if present
DO $$
BEGIN
  IF to_regclass('public.booking_slots') IS NOT NULL THEN
    INSERT INTO public.slot_rules (
      id, created_at, start_date, end_date, start_time, end_time, repeat_type, weekdays, label, is_active
    )
    SELECT
      b.id,
      b.created_at,
      b.slot_date,
      b.slot_date,
      b.start_time,
      b.end_time,
      'once',
      '{}'::INT[],
      COALESCE(b.label, ''),
      b.is_active
    FROM public.booking_slots b
    ON CONFLICT (id) DO NOTHING;

    DROP TABLE IF EXISTS public.booking_slots CASCADE;
  END IF;
END $$;

-- 9. Create Offers Config Table (single-row admin-managed offers configuration)
CREATE TABLE IF NOT EXISTS public.offers_config (
  id TEXT PRIMARY KEY DEFAULT 'active-offers',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  is_active BOOLEAN NOT NULL DEFAULT true,
  offer_mode TEXT NOT NULL DEFAULT 'auto' CHECK (offer_mode IN ('auto', 'all-courses', 'selected-courses', 'single-course', 'comm-gym')),
  global_discount_percent NUMERIC NOT NULL DEFAULT 20,
  selected_course_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  single_course_id TEXT NOT NULL DEFAULT 'spoken-english',
  custom_headline TEXT NOT NULL DEFAULT '',
  comm_gym_offer_active BOOLEAN NOT NULL DEFAULT false,
  comm_gym_discount_percent NUMERIC NOT NULL DEFAULT 0,
  comm_gym_monthly_price NUMERIC NOT NULL DEFAULT 1999,
  comm_gym_original_price NUMERIC NOT NULL DEFAULT 0,
  comm_gym_badge_text TEXT NOT NULL DEFAULT 'Founding Offer',
  comm_gym_title TEXT NOT NULL DEFAULT 'Communication Gym Membership',
  comm_gym_subtitle TEXT NOT NULL DEFAULT 'Role-plays, debates & live feedback 3 days/week in small 8-member cohorts.'
);

ALTER TABLE public.offers_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read offers_config" ON public.offers_config;
CREATE POLICY "Allow public read offers_config"
  ON public.offers_config
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon and auth manage offers_config" ON public.offers_config;
CREATE POLICY "Allow anon and auth manage offers_config"
  ON public.offers_config
  FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

INSERT INTO public.offers_config (id)
VALUES ('active-offers')
ON CONFLICT (id) DO NOTHING;

-- 10. Schema-level grants for anon and authenticated roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.leads TO anon, authenticated;
GRANT ALL ON TABLE public.testimonials TO anon, authenticated;
GRANT ALL ON TABLE public.courses TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.trainer_profile TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.contest_config TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.contest_entries TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.student_rating_images TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.slot_rules TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.slot_exceptions TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.offers_config TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 10. Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
