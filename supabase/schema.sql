-- ============================================================================
-- IBS Hyderabad — Digital Assistantship Program (DAP) Portal
-- Complete Supabase PostgreSQL Schema (Idempotent / Safe to Re-run)
-- ============================================================================
-- Instructions:
--   1. Open your Supabase project -> SQL Editor -> New Query.
--   2. Paste this ENTIRE file and click "Run".
--   3. Keep RLS enabled (default below). All portal access runs securely
--      through the Next.js server API routes using SUPABASE_SERVICE_ROLE_KEY,
--      which prevents anonymous public access to student data or PIN hashes.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Helper function for automatic updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PORTAL SETTINGS (Recruitment toggle, Stipend notice, Brand Safety rules)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.portal_settings (
  id TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_portal_settings_updated_at ON public.portal_settings;
CREATE TRIGGER trg_portal_settings_updated_at
  BEFORE UPDATE ON public.portal_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.portal_settings (id, value)
VALUES
  (
    'recruitment',
    '{
      "is_open": false,
      "cohort_label": "June Recruitment",
      "instructions": "Upload your resume (and optional photography/editing portfolio) to Google Drive, set sharing to Anyone with the link can view, and paste the links below. Having an iPhone is a plus but not mandatory."
    }'::jsonb
  ),
  (
    'stipend_defaults',
    '{
      "monthly_amount": 6000,
      "payment_note_header": "IBS Hyderabad — Digital Assistantship Program (DAP)",
      "director_title": "Director, IBS Hyderabad",
      "disbursement_note": "Stipend payment notes are prepared in the last week of every month, signed by the Director, and dispatched by envelope to HQ for approval. Disbursement typically takes 20–25 days after dispatch."
    }'::jsonb
  ),
  (
    'brand_safety_rules',
    '[
      "Positive, constructive tone — zero negativity toward the college, faculty, or peers",
      "Nothing vulgar, indecent, profanity-laden, or explicit in visuals, audio, or captions",
      "Respectful of all religions, cultures, regions, and belief systems",
      "Factual claims (placements, events, IBSAT dates, speaker titles) are verified",
      "Subject consent respected for guest speakers, alumni, and placed students"
    ]'::jsonb
  ),
  (
    'portal_info',
    '{
      "drive_upload_guide": "Upload edited Reels/videos/photos to the shared DAP Google Drive folder, set permission to Anyone with the link can view, and paste the link here. Do not send final videos on WhatsApp."
    }'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. MEMBERS (30 Active Students incl. 3 DAP Heads, plus Bench / Resigned)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_no TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  year SMALLINT NOT NULL CHECK (year IN (1, 2)),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'head')),
  head_portfolio TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'bench', 'resigned', 'graduated')),
  has_iphone BOOLEAN NOT NULL DEFAULT FALSE,
  device_model TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}'::text[],
  pin_hash TEXT,
  pin_set_at TIMESTAMPTZ,
  failed_pin_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  joined_at DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_status ON public.members (status);
CREATE INDEX IF NOT EXISTS idx_members_role ON public.members (role);

DROP TRIGGER IF EXISTS trg_members_updated_at ON public.members;
CREATE TRIGGER trg_members_updated_at
  BEFORE UPDATE ON public.members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. PIN RESET REQUESTS (Coordinator-Approved One-Time 6-Digit Reset Code)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pin_reset_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  enrollment_no TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'code_issued', 'used', 'rejected', 'expired')),
  student_note TEXT,
  code_hash TEXT,
  code_expires_at TIMESTAMPTZ,
  verify_attempts INTEGER NOT NULL DEFAULT 0,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_pin_resets_status ON public.pin_reset_requests (status, requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_pin_resets_member ON public.pin_reset_requests (member_id);

-- ----------------------------------------------------------------------------
-- 4. EVENTS (Faculty Event Coverage Requests)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code TEXT NOT NULL UNIQUE,
  event_name TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  venue TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  faculty_department TEXT,
  faculty_email TEXT NOT NULL,
  faculty_phone TEXT NOT NULL,
  deliverables TEXT[] NOT NULL DEFAULT '{}'::text[],
  instructions TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  assigned_head_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  coordinator_notes TEXT,
  faculty_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_date ON public.events (event_date ASC);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events (status);

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. EVENT ASSIGNMENTS (Which students cover which event + attendance)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  assignment_role TEXT DEFAULT 'Photographer / Videographer',
  attendance_status TEXT NOT NULL DEFAULT 'assigned' CHECK (attendance_status IN ('assigned', 'checked_in', 'completed', 'late', 'no_show', 'excused')),
  media_drive_url TEXT,
  student_notes TEXT,
  feedback_note TEXT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_event_assignments_event ON public.event_assignments (event_id);
CREATE INDEX IF NOT EXISTS idx_event_assignments_member ON public.event_assignments (member_id);

-- ----------------------------------------------------------------------------
-- 6. CONTENT SUBMISSIONS (Video Verification Queue + Calendar + Backup Bank)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('reel', 'youtube_video', 'photo_set', 'interview', 'meme_fun', 'ibsat_promo', 'placement_story', 'campus_feature', 'other')),
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'ibsat', 'event', 'placement', 'guest_speaker', 'alumni', 'campus_canteen', 'fun_viral', 'evergreen')),
  platforms TEXT[] NOT NULL DEFAULT '{}'::text[],
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  submitted_by UUID REFERENCES public.members(id) ON DELETE SET NULL,
  submitted_by_label TEXT,
  drive_url TEXT NOT NULL,
  drive_file_id TEXT,
  proposed_caption TEXT,
  target_date DATE,
  is_evergreen_backup BOOLEAN NOT NULL DEFAULT FALSE,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'head_approved', 'edits_requested', 'coordinator_approved', 'scheduled', 'published', 'rejected')),
  head_reviewer_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  head_notes TEXT,
  head_reviewed_at TIMESTAMPTZ,
  coordinator_notes TEXT,
  brand_safety_checks JSONB NOT NULL DEFAULT '{}'::jsonb,
  coordinator_reviewed_at TIMESTAMPTZ,
  published_url TEXT,
  published_at TIMESTAMPTZ,
  published_by_label TEXT,
  views_count INTEGER NOT NULL DEFAULT 0,
  likes_count INTEGER NOT NULL DEFAULT 0,
  shares_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_status ON public.content_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_evergreen ON public.content_submissions (is_evergreen_backup) WHERE is_evergreen_backup = TRUE;
CREATE INDEX IF NOT EXISTS idx_content_target_date ON public.content_submissions (target_date);

DROP TRIGGER IF EXISTS trg_content_submissions_updated_at ON public.content_submissions;
CREATE TRIGGER trg_content_submissions_updated_at
  BEFORE UPDATE ON public.content_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. PERFORMANCE REVIEWS (Monthly 10-Point Student Scorecard)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.performance_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  review_month TEXT NOT NULL CHECK (review_month ~ '^\d{4}-\d{2}$'),
  events_covered INTEGER NOT NULL DEFAULT 0,
  content_delivered INTEGER NOT NULL DEFAULT 0,
  punctuality_score SMALLINT NOT NULL DEFAULT 3 CHECK (punctuality_score BETWEEN 0 AND 3),
  quality_score SMALLINT NOT NULL DEFAULT 3 CHECK (quality_score BETWEEN 0 AND 3),
  conduct_score SMALLINT NOT NULL DEFAULT 2 CHECK (conduct_score BETWEEN 0 AND 2),
  initiative_score SMALLINT NOT NULL DEFAULT 2 CHECK (initiative_score BETWEEN 0 AND 2),
  total_score SMALLINT GENERATED ALWAYS AS (punctuality_score + quality_score + conduct_score + initiative_score) STORED,
  stipend_recommended BOOLEAN NOT NULL DEFAULT TRUE,
  reviewer_note TEXT,
  warning_issued BOOLEAN NOT NULL DEFAULT FALSE,
  reviewed_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (member_id, review_month)
);

CREATE INDEX IF NOT EXISTS idx_perf_month ON public.performance_reviews (review_month);

DROP TRIGGER IF EXISTS trg_performance_reviews_updated_at ON public.performance_reviews;
CREATE TRIGGER trg_performance_reviews_updated_at
  BEFORE UPDATE ON public.performance_reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. STIPEND BATCHES & ENTRIES (Monthly Payment Note & HQ Dispatch Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stipend_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stipend_month TEXT NOT NULL UNIQUE CHECK (stipend_month ~ '^\d{4}-\d{2}$'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'note_prepared', 'director_signed', 'sent_to_hq', 'paid')),
  amount_per_student INTEGER NOT NULL DEFAULT 6000,
  total_students INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  note_prepared_date DATE,
  director_signed_date DATE,
  dispatched_to_hq_date DATE,
  paid_date DATE,
  envelope_ref TEXT,
  coordinator_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_stipend_batches_updated_at ON public.stipend_batches;
CREATE TRIGGER trg_stipend_batches_updated_at
  BEFORE UPDATE ON public.stipend_batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stipend_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES public.stipend_batches(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL DEFAULT 6000,
  status TEXT NOT NULL DEFAULT 'eligible' CHECK (status IN ('eligible', 'held', 'excluded', 'paid')),
  remarks TEXT,
  UNIQUE (batch_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_stipend_entries_batch ON public.stipend_entries (batch_id);
CREATE INDEX IF NOT EXISTS idx_stipend_entries_member ON public.stipend_entries (member_id);

-- ----------------------------------------------------------------------------
-- 9. RECRUITMENT APPLICATIONS (Mid-June 1st-Year Intake)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.recruitment_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_no TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  cohort_label TEXT NOT NULL DEFAULT 'June Recruitment',
  batch_section TEXT,
  has_iphone BOOLEAN NOT NULL DEFAULT FALSE,
  device_model TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}'::text[],
  resume_url TEXT NOT NULL,
  portfolio_url TEXT,
  pitch TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'shortlisted', 'interviewed', 'selected', 'bench', 'rejected')),
  interviewer_name TEXT,
  interview_score SMALLINT CHECK (interview_score IS NULL OR (interview_score BETWEEN 0 AND 10)),
  interview_notes TEXT,
  converted_member_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recruitment_status ON public.recruitment_applications (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_recruitment_updated_at ON public.recruitment_applications;
CREATE TRIGGER trg_recruitment_updated_at
  BEFORE UPDATE ON public.recruitment_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. SOCIAL METRICS (Monthly Platform Stats for HQ / VP Marketing Reports)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.social_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_month TEXT NOT NULL CHECK (metric_month ~ '^\d{4}-\d{2}$'),
  platform TEXT NOT NULL CHECK (platform IN ('Instagram', 'YouTube', 'Facebook', 'LinkedIn', 'X', 'Threads', 'Reddit')),
  followers INTEGER NOT NULL DEFAULT 0,
  net_new_followers INTEGER NOT NULL DEFAULT 0,
  posts_count INTEGER NOT NULL DEFAULT 0,
  total_views INTEGER NOT NULL DEFAULT 0,
  total_engagements INTEGER NOT NULL DEFAULT 0,
  top_post_title TEXT,
  top_post_url TEXT,
  recorded_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (metric_month, platform)
);

CREATE INDEX IF NOT EXISTS idx_social_metrics_month ON public.social_metrics (metric_month);

DROP TRIGGER IF EXISTS trg_social_metrics_updated_at ON public.social_metrics;
CREATE TRIGGER trg_social_metrics_updated_at
  BEFORE UPDATE ON public.social_metrics
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 11. INCIDENTS LOG (Private Faculty/Student Friction Tracking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  member_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  severity TEXT NOT NULL DEFAULT 'low' CHECK (severity IN ('low', 'medium', 'high')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  resolution TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 12. ANNOUNCEMENTS (Pinned Notices Mirroring Key WhatsApp Instructions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all', 'heads_only')),
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 13. AI IDEA LOGS (Gemini Idea Studio History + Hourly Rate Limiting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_idea_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID REFERENCES public.members(id) ON DELETE SET NULL,
  author_label TEXT,
  tool_type TEXT NOT NULL CHECK (tool_type IN ('video_ideas', 'captions', 'safety_check', 'hq_summary')),
  prompt_summary TEXT NOT NULL,
  output_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_logs_created ON public.ai_idea_logs (created_at DESC);

-- ----------------------------------------------------------------------------
-- SECURITY: ENABLE ROW LEVEL SECURITY ON EVERY TABLE (Deny-all for anon/public)
-- All portal traffic routes through Next.js API routes with SERVICE_ROLE_KEY.
-- ----------------------------------------------------------------------------
ALTER TABLE public.portal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pin_reset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stipend_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stipend_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_idea_logs ENABLE ROW LEVEL SECURITY;

-- End of Schema
