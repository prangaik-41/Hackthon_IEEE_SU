-- =====================================================================
-- IEEE Project Exhibition & Innovation Pitch — core schema
-- PostgreSQL 15+ (Supabase). All business rules are enforced server-side
-- by constraints, triggers and SECURITY DEFINER functions (see 0002).
-- =====================================================================

-- ---------- Enumerations ----------
create type public.app_role as enum (
  'super_admin', 'competition_admin', 'verification_officer', 'jury', 'participant'
);

create type public.team_status as enum (
  'draft', 'invitation_pending', 'awaiting_member_confirmation', 'verification_pending',
  'partially_verified', 'fully_verified', 'registration_submitted', 'approved',
  'rejected', 'requires_correction'
);

create type public.member_role as enum ('leader', 'member');

create type public.invitation_status as enum (
  'pending', 'accepted', 'declined', 'cancelled', 'expired', 'superseded'
);

create type public.email_verification_status as enum ('pending', 'verified');

create type public.institution_verification_status as enum (
  'not_submitted', 'pending', 'approved', 'rejected', 'resubmission_requested'
);

create type public.document_status as enum (
  'pending', 'approved', 'rejected', 'resubmission_requested', 'superseded'
);

create type public.project_status as enum (
  'draft', 'submitted', 'under_review', 'shortlisted', 'not_shortlisted',
  'finalist', 'winner', 'disqualified'
);

create type public.evaluation_status as enum ('draft', 'submitted');

create type public.certificate_type as enum (
  'participation', 'finalist', 'winner', 'special_recognition'
);

create type public.announcement_category as enum (
  'general', 'registration', 'deadline', 'verification', 'shortlisting', 'final_round', 'results'
);

create type public.announcement_audience as enum (
  'public', 'participants', 'leaders', 'jury', 'staff'
);

-- ---------- Event settings (singleton) ----------
create table public.event_settings (
  id smallint primary key default 1 check (id = 1),
  event_title text not null default 'Project Exhibition & Innovation Pitch',
  tagline text not null default 'From Ideas to Engineering Impact.',
  event_description text not null default 'An innovation-driven platform that brings together student innovators to present their engineering projects, demonstrate practical solutions and pitch technologies with the potential to create meaningful real-world impact.',
  organizer text not null default 'IEEE Student Branch, Sanjivani University',
  affiliation text not null default 'IEEE Region 10',
  about_text text,
  eligibility_text text,
  rules_text text,
  prizes_text text,
  edition_year integer not null default 2026 check (edition_year between 2000 and 2100),
  team_id_prefix text not null default 'IEEE-PEIP' check (team_id_prefix ~ '^[A-Z0-9-]{2,24}$'),
  submission_id_prefix text not null default 'PEIP-SUB' check (submission_id_prefix ~ '^[A-Z0-9-]{2,24}$'),
  certificate_id_prefix text not null default 'PEIP-CERT' check (certificate_id_prefix ~ '^[A-Z0-9-]{2,24}$'),
  -- Business rule 1: exactly four innovators. Stored for display, locked by constraint.
  team_size smallint not null default 4 check (team_size = 4),
  event_date timestamptz,
  event_end_date timestamptz,
  venue text,
  registration_open boolean not null default false,
  registration_opens_at timestamptz,
  registration_closes_at timestamptz,
  member_change_deadline timestamptz,
  verification_deadline timestamptz,
  project_submission_deadline timestamptz,
  require_institutional_verification boolean not null default true,
  leader_only_project_submission boolean not null default true,
  require_team_approval_for_project boolean not null default false,
  allow_resubmission boolean not null default true,
  required_project_files text[] not null default array['abstract', 'presentation'],
  invitation_expiry_days integer not null default 7 check (invitation_expiry_days between 1 and 60),
  max_id_document_mb integer not null default 5 check (max_id_document_mb between 1 and 50),
  max_project_file_mb integer not null default 25 check (max_project_file_mb between 1 and 50),
  allowed_id_mime_types text[] not null default array['application/pdf', 'image/jpeg', 'image/png'],
  allowed_project_mime_types text[] not null default array[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/zip'
  ],
  results_published boolean not null default false,
  jury_can_view_team_details boolean not null default false,
  jury_can_view_other_scores boolean not null default false,
  tie_break_criteria uuid[] not null default '{}',
  contact_email text,
  contact_phone text,
  contact_address text,
  social_links jsonb not null default '{}'::jsonb,
  signatory_name text,
  signatory_title text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- Sequence counters for human-readable IDs (transaction-safe via upsert).
create table public.id_counters (
  kind text not null,
  year integer not null,
  value integer not null default 0,
  primary key (kind, year)
);

-- ---------- Users & profiles ----------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.app_role not null default 'participant',
  is_active boolean not null default true,
  email_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index users_email_lower_key on public.users (lower(email));
create index users_role_idx on public.users (role);

create table public.participant_profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  full_name text,
  personal_email text,
  mobile text check (mobile is null or mobile ~ '^\+?[0-9 ]{10,16}$'),
  college text,
  department text,
  academic_year text,
  enrollment_no text check (enrollment_no is null or length(enrollment_no) between 3 and 40),
  linkedin_url text check (linkedin_url is null or linkedin_url ~* '^https://([a-z]+\.)?linkedin\.com/'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Duplicate prevention: one enrollment / PRN number per platform account.
create unique index participant_profiles_enrollment_key
  on public.participant_profiles (upper(regexp_replace(enrollment_no, '\s', '', 'g')))
  where enrollment_no is not null;
create index participant_profiles_department_idx on public.participant_profiles (department);

-- ---------- Categories ----------
create table public.competition_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null,
  description text not null default '',
  eligibility text,
  project_requirements text,
  submission_requirements text,
  evaluation_notes text,
  icon text not null default 'Cpu',
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Teams ----------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  team_code text not null unique,
  name text not null check (length(trim(name)) between 3 and 60),
  category_id uuid references public.competition_categories (id) on delete set null,
  college text not null,
  department text not null,
  academic_year text not null,
  description text,
  leader_id uuid not null references public.users (id) on delete restrict,
  status public.team_status not null default 'draft',
  registration_submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.users (id),
  review_note text,
  member_changes_unlocked boolean not null default false,
  is_shortlisted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index teams_name_lower_key on public.teams (lower(trim(name)));
create index teams_status_idx on public.teams (status);
create index teams_category_idx on public.teams (category_id);

create table public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  slot smallint not null check (slot between 2 and 4),
  invited_by uuid not null references public.users (id),
  full_name text not null,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  mobile text,
  college text,
  department text,
  academic_year text,
  student_id text,
  linkedin_url text,
  token_hash text not null unique,
  status public.invitation_status not null default 'pending',
  expires_at timestamptz not null,
  sent_count integer not null default 1,
  last_sent_at timestamptz not null default now(),
  responded_at timestamptz,
  response_note text,
  accepted_user_id uuid references public.users (id),
  created_at timestamptz not null default now()
);
create unique index team_invitations_pending_slot_key
  on public.team_invitations (team_id, slot) where status = 'pending';
create unique index team_invitations_pending_email_key
  on public.team_invitations (team_id, lower(email)) where status = 'pending';
create index team_invitations_email_idx on public.team_invitations (lower(email));

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete restrict,
  role public.member_role not null,
  slot smallint not null check (slot between 1 and 4),
  invitation_id uuid references public.team_invitations (id),
  joined_at timestamptz not null default now(),
  unique (team_id, slot),
  -- Business rule 7: one active team per participant (single competition edition per deployment).
  unique (user_id),
  check ((role = 'leader' and slot = 1) or (role = 'member' and slot between 2 and 4))
);
create unique index team_members_one_leader_key on public.team_members (team_id) where role = 'leader';
create index team_members_team_idx on public.team_members (team_id);

-- ---------- Verification ----------
create table public.participant_verifications (
  user_id uuid primary key references public.users (id) on delete cascade,
  email_status public.email_verification_status not null default 'pending',
  email_verified_at timestamptz,
  institution_status public.institution_verification_status not null default 'not_submitted',
  institution_submitted_at timestamptz,
  institution_reviewed_by uuid references public.users (id),
  institution_reviewed_at timestamptz,
  institution_review_reason text,
  admin_notes text,
  updated_at timestamptz not null default now()
);
create index participant_verifications_inst_idx on public.participant_verifications (institution_status);

create table public.verification_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  document_type text not null default 'student_id' check (document_type in ('student_id', 'bonafide', 'fee_receipt', 'other_institutional_proof')),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  status public.document_status not null default 'pending',
  uploaded_at timestamptz not null default now(),
  reviewed_by uuid references public.users (id),
  reviewed_at timestamptz,
  review_reason text,
  review_notes text
);
create index verification_documents_user_idx on public.verification_documents (user_id, uploaded_at desc);
create index verification_documents_status_idx on public.verification_documents (status);

-- ---------- Projects ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null unique references public.teams (id) on delete cascade,
  submission_code text unique,
  category_id uuid references public.competition_categories (id) on delete set null,
  title text not null default '',
  problem_statement text,
  proposed_solution text,
  abstract text,
  objectives text,
  innovation text,
  methodology text,
  technologies text[] not null default '{}',
  hardware_components text,
  software_components text,
  expected_outcomes text,
  applications text,
  future_scope text,
  development_stage text check (development_stage is null or development_stage in ('idea', 'design', 'proof_of_concept', 'working_prototype', 'pilot', 'deployed')),
  video_url text check (video_url is null or video_url ~* '^https://'),
  github_url text check (github_url is null or github_url ~* '^https://'),
  status public.project_status not null default 'draft',
  current_version integer not null default 0,
  first_submitted_at timestamptz,
  last_submitted_at timestamptz,
  edit_unlocked boolean not null default false,
  is_public boolean not null default false,
  public_summary text,
  status_note text,
  created_by uuid references public.users (id),
  updated_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_status_idx on public.projects (status);
create index projects_category_idx on public.projects (category_id);
create index projects_public_idx on public.projects (is_public) where is_public;

create table public.project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('abstract', 'report', 'presentation', 'image', 'additional')),
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  uploaded_by uuid references public.users (id),
  created_at timestamptz not null default now()
);
create index project_files_project_idx on public.project_files (project_id);

create table public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  version integer not null,
  submitted_by uuid not null references public.users (id),
  submitted_at timestamptz not null default now(),
  snapshot jsonb not null,
  files jsonb not null default '[]'::jsonb,
  unique (project_id, version)
);

-- ---------- Rounds, jury, evaluation ----------
create table public.competition_rounds (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.jury_members (
  user_id uuid primary key references public.users (id) on delete cascade,
  display_name text not null,
  designation text,
  organization text,
  expertise text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.jury_assignments (
  id uuid primary key default gen_random_uuid(),
  jury_user_id uuid not null references public.jury_members (user_id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  round_id uuid not null references public.competition_rounds (id) on delete cascade,
  assigned_by uuid references public.users (id),
  assigned_at timestamptz not null default now(),
  unique (jury_user_id, project_id, round_id)
);
create index jury_assignments_project_idx on public.jury_assignments (project_id);

create table public.evaluation_criteria (
  id uuid primary key default gen_random_uuid(),
  round_id uuid references public.competition_rounds (id) on delete cascade,
  name text not null,
  description text,
  weight numeric(6, 2) not null check (weight > 0 and weight <= 100),
  max_score numeric(6, 2) not null default 10 check (max_score > 0 and max_score <= 1000),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null unique references public.jury_assignments (id) on delete cascade,
  jury_user_id uuid not null references public.jury_members (user_id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  round_id uuid not null references public.competition_rounds (id) on delete cascade,
  status public.evaluation_status not null default 'draft',
  overall_comments text,
  coi_declared_at timestamptz,
  has_conflict boolean not null default false,
  conflict_details text,
  weighted_score numeric(7, 3),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index evaluations_project_idx on public.evaluations (project_id, round_id);

create table public.evaluation_scores (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations (id) on delete cascade,
  criterion_id uuid not null references public.evaluation_criteria (id) on delete cascade,
  score numeric(6, 2) not null check (score >= 0),
  comment text,
  unique (evaluation_id, criterion_id)
);

create table public.results (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  category_id uuid references public.competition_categories (id) on delete set null,
  round_id uuid references public.competition_rounds (id) on delete set null,
  position integer check (position is null or position > 0),
  award text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.users (id),
  created_at timestamptz not null default now()
);

-- ---------- Communication ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 160),
  body text not null,
  category public.announcement_category not null default 'general',
  audience public.announcement_audience not null default 'public',
  is_published boolean not null default false,
  publish_at timestamptz not null default now(),
  pinned boolean not null default false,
  send_email boolean not null default false,
  emailed_at timestamptz,
  created_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index announcements_publish_idx on public.announcements (is_published, publish_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  kind text not null default 'general',
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.email_templates (
  key text primary key,
  description text not null,
  subject text not null,
  body_html text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.users (id)
);

create table public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  to_email text not null,
  template_key text not null references public.email_templates (key),
  variables jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index email_outbox_pending_idx on public.email_outbox (status, created_at) where status in ('pending', 'failed');

create table public.sent_reminders (
  key text primary key,
  sent_at timestamptz not null default now()
);

-- ---------- Certificates ----------
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_code text not null unique,
  user_id uuid not null references public.users (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  type public.certificate_type not null,
  recipient_name text not null,
  team_name text not null,
  project_title text,
  award_text text,
  issue_date date not null default current_date,
  signatory_name text,
  signatory_title text,
  issued_by uuid references public.users (id),
  revoked_at timestamptz,
  revoke_reason text,
  created_at timestamptz not null default now()
);
create unique index certificates_one_active_per_type
  on public.certificates (user_id, type, coalesce(award_text, ''))
  where revoked_at is null;

-- ---------- Public content ----------
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  key text unique,
  title text not null,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.process_steps (
  id uuid primary key default gen_random_uuid(),
  step_no integer not null,
  title text not null,
  description text,
  icon text not null default 'Circle',
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------- Audit & rate limiting ----------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.users (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  team_id uuid references public.teams (id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_team_idx on public.audit_logs (team_id, created_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

-- updated_at maintenance
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['users','participant_profiles','competition_categories','teams',
    'participant_verifications','projects','evaluations','announcements','faqs',
    'timeline_events','process_steps','email_templates','event_settings']
  loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;
