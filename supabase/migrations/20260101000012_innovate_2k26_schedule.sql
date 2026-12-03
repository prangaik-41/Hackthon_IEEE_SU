-- 0012 · IEEE INNOVATE 2K26 — official competition timeline
--   Round 1 · Registration ............ 5 – 18 December 2026
--   Round 2 · Second Round ............ 18 – 22 December 2026
--   Round 3 · Grand Finale (Offline) .. 27 December 2026, Sanjivani University
-- All times are Indian Standard Time (+05:30). Deadlines close at 23:59:59 IST.

-- ---------- Rounds may now be a registration round ----------
alter table public.competition_rounds drop constraint if exists competition_rounds_mode_check;
alter table public.competition_rounds add constraint competition_rounds_mode_check
  check (mode in ('registration', 'online', 'submission', 'offline'));

update public.competition_rounds set
  name = 'Round 1 — Registration',
  mode = 'registration',
  description = 'Create your account, build your team of 2–4 innovators, complete individual verification and submit your team registration on this platform.',
  starts_at = '2026-12-05 00:00:00+05:30',
  ends_at = '2026-12-18 23:59:59+05:30',
  venue = 'Online · this platform',
  sort_order = 1,
  is_active = true
where round_no = 1;

update public.competition_rounds set
  name = 'Round 2 — Second Round',
  mode = 'submission',
  description = 'Registered teams submit their project details and presentation (PPT / PDF) on the platform for jury evaluation and shortlisting for the Grand Finale.',
  starts_at = '2026-12-18 00:00:00+05:30',
  ends_at = '2026-12-22 23:59:59+05:30',
  venue = 'Online submission',
  sort_order = 2,
  is_active = true
where round_no = 2;

update public.competition_rounds set
  name = 'Round 3 — Grand Finale (Offline)',
  mode = 'offline',
  description = 'Shortlisted teams demonstrate their prototypes and pitch live to the expert jury at Sanjivani University.',
  starts_at = '2026-12-27 00:00:00+05:30',
  ends_at = null,
  venue = 'Sanjivani University, Kopargaon',
  sort_order = 3,
  is_active = true
where round_no = 3;

-- Recreate any round an administrator may have deleted.
insert into public.competition_rounds (round_no, name, mode, description, starts_at, ends_at, venue, sort_order)
select v.round_no, v.name, v.mode, v.description, v.starts_at::timestamptz, v.ends_at::timestamptz, v.venue, v.round_no
from (values
  (1, 'Round 1 — Registration', 'registration', 'Create your account, build your team of 2–4 innovators, complete individual verification and submit your team registration on this platform.', '2026-12-05 00:00:00+05:30', '2026-12-18 23:59:59+05:30', 'Online · this platform'),
  (2, 'Round 2 — Second Round', 'submission', 'Registered teams submit their project details and presentation (PPT / PDF) on the platform for jury evaluation and shortlisting for the Grand Finale.', '2026-12-18 00:00:00+05:30', '2026-12-22 23:59:59+05:30', 'Online submission'),
  (3, 'Round 3 — Grand Finale (Offline)', 'offline', 'Shortlisted teams demonstrate their prototypes and pitch live to the expert jury at Sanjivani University.', '2026-12-27 00:00:00+05:30', null, 'Sanjivani University, Kopargaon')
) as v(round_no, name, mode, description, starts_at, ends_at, venue)
where not exists (select 1 from public.competition_rounds r where r.round_no = v.round_no);

-- ---------- Event settings: title, registration window and deadlines ----------
-- Stage tracker: 0 Round 1 Registration · 1 Round 2 · 2 Round 3 Grand Finale · 3 Results
alter table public.event_settings drop constraint if exists event_settings_current_stage_check;
update public.event_settings set current_stage = case
  when current_stage >= 4 then 3
  when current_stage = 3 then 2
  when current_stage = 2 then 1
  else 0 end
where id = 1;
alter table public.event_settings add constraint event_settings_current_stage_check check (current_stage between 0 and 3);

update public.event_settings set
  event_title = 'IEEE INNOVATE 2K26',
  -- Registration opens and closes automatically within this window.
  registration_open = true,
  registration_opens_at = '2026-12-05 00:00:00+05:30',
  registration_closes_at = '2026-12-18 23:59:59+05:30',
  member_change_deadline = '2026-12-18 23:59:59+05:30',
  verification_deadline = '2026-12-18 23:59:59+05:30',
  project_submission_deadline = '2026-12-22 23:59:59+05:30',
  event_date = '2026-12-27 00:00:00+05:30',
  venue = coalesce(nullif(trim(venue), ''), 'Sanjivani University, Kopargaon')
where id = 1;

-- ---------- Timeline ----------
update public.timeline_events set key = 'round2_start' where key = 'round1_online'
  and not exists (select 1 from public.timeline_events where key = 'round2_start');
delete from public.timeline_events where key = 'round1_online';

insert into public.timeline_events (key, title, description, starts_at, ends_at, sort_order, is_active)
values
  ('registration_opening', 'Round 1 — Registration Opens', 'Create your account, build your team of 2–4 innovators and start individual verification.', '2026-12-05 00:00:00+05:30', null, 1, true),
  ('registration_closing', 'Round 1 — Registration Closes', 'Last date to complete verification and submit your team registration.', '2026-12-18 23:59:59+05:30', null, 2, true),
  ('verification_deadline', 'Verification Deadline', 'Every team member must complete email and institutional verification.', '2026-12-18 23:59:59+05:30', null, 3, true),
  ('round2_start', 'Round 2 — Second Round Begins', 'Registered teams submit project details and their presentation (PPT / PDF).', '2026-12-18 00:00:00+05:30', '2026-12-22 23:59:59+05:30', 4, true),
  ('submission_deadline', 'Round 2 — Submission Deadline', 'Last date to submit the project details and presentation.', '2026-12-22 23:59:59+05:30', null, 5, true),
  ('shortlist', 'Shortlist Announcement', 'Teams qualifying for the Grand Finale are announced on the platform.', null, null, 6, true),
  ('final_exhibition', 'Round 3 — Grand Finale (Offline)', 'Shortlisted teams present and pitch live at Sanjivani University.', '2026-12-27 00:00:00+05:30', null, 7, true),
  ('winners', 'Winner Announcement', 'Winners are announced after the Grand Finale.', null, null, 8, true)
on conflict (key) do update set
  title = excluded.title,
  description = excluded.description,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  sort_order = excluded.sort_order,
  is_active = true;

-- ---------- Competition process ----------
update public.process_steps p set title = v.title, description = v.description, icon = v.icon
from (values
  (1, 'Create Your Account', 'Sign up with your institutional email address and verify it.', 'UserPlus'),
  (2, 'Build Your Team (2–4 Members)', 'The Team Leader creates the team and invites one to three members.', 'Users'),
  (3, 'Complete Individual Verification', 'Every innovator verifies their email and uploads institutional proof.', 'ShieldCheck'),
  (4, 'Round 1 — Submit Team Registration', 'Submit your verified team registration between 5 and 18 December 2026.', 'BadgeCheck'),
  (5, 'Register Your Project', 'Describe the problem, your solution and the technology behind it.', 'ClipboardList'),
  (6, 'Round 2 — Second Round', 'Submit project details and your presentation (PPT / PDF) between 18 and 22 December 2026.', 'Presentation'),
  (7, 'Shortlisting', 'The jury evaluates submissions and shortlists teams for the Grand Finale.', 'ListChecks'),
  (8, 'Round 3 — Grand Finale (Offline)', 'Shortlisted teams demonstrate prototypes and pitch live at Sanjivani University on 27 December 2026.', 'Building2'),
  (9, 'Results Announcement', 'Official results are published on the platform.', 'Trophy')
) as v(step_no, title, description, icon)
where p.step_no = v.step_no;

-- ---------- FAQ ----------
insert into public.faqs (question, answer, sort_order)
select 'What are the competition rounds and dates?',
       'Round 1 — Registration: 5 to 18 December 2026. Round 2 — Second Round (project and presentation submission): 18 to 22 December 2026. Round 3 — Grand Finale (Offline) at Sanjivani University: 27 December 2026.',
       0
where not exists (select 1 from public.faqs where question = 'What are the competition rounds and dates?');
