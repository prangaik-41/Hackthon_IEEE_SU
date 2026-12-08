-- 0015 · Revised IEEE INNOVATE 2K26 timeline (all times IST, deadlines close at 23:59:59)
--   Registration opens ........ 9 December 2026
--   Registration deadline ..... 20 December 2026
--   Second Round .............. 20 – 27 December 2026
--   Grand Finale (Offline) .... 3 January 2027, Sanjivani University

update public.event_settings set
  registration_open = true,
  registration_opens_at = '2026-12-09 00:00:00+05:30',
  registration_closes_at = '2026-12-20 23:59:59+05:30',
  member_change_deadline = '2026-12-20 23:59:59+05:30',
  verification_deadline = '2026-12-20 23:59:59+05:30',
  project_submission_deadline = '2026-12-27 23:59:59+05:30',
  event_date = '2027-01-03 00:00:00+05:30'
where id = 1;

update public.competition_rounds set starts_at = '2026-12-09 00:00:00+05:30', ends_at = '2026-12-20 23:59:59+05:30' where round_no = 1;
update public.competition_rounds set starts_at = '2026-12-20 00:00:00+05:30', ends_at = '2026-12-27 23:59:59+05:30' where round_no = 2;
update public.competition_rounds set starts_at = '2027-01-03 00:00:00+05:30', ends_at = null where round_no = 3;

update public.timeline_events t set title = v.title, description = v.description,
  starts_at = v.starts_at::timestamptz, ends_at = v.ends_at::timestamptz, sort_order = v.sort_order, is_active = true
from (values
  ('registration_opening', 'Round 1 — Registration Opens', 'Create your account, build your team of 2–4 innovators and start individual verification.', '2026-12-09 00:00:00+05:30', null, 1),
  ('registration_closing', 'Round 1 — Registration Deadline', 'Last date to complete verification and submit your team registration.', '2026-12-20 23:59:59+05:30', null, 2),
  ('verification_deadline', 'Verification Deadline', 'Every team member must complete email and institutional verification.', '2026-12-20 23:59:59+05:30', null, 3),
  ('round2_start', 'Round 2 — Second Round', 'Registered teams submit project details and their presentation (PPT / PDF).', '2026-12-20 00:00:00+05:30', '2026-12-27 23:59:59+05:30', 4),
  ('submission_deadline', 'Round 2 — Submission Deadline', 'Last date to submit the project details and presentation.', '2026-12-27 23:59:59+05:30', null, 5),
  ('shortlist', 'Shortlist Announcement', 'Teams qualifying for the Grand Finale are announced on the platform.', null, null, 6),
  ('final_exhibition', 'Round 3 — Grand Finale (Offline)', 'Shortlisted teams present and pitch live at Sanjivani University.', '2027-01-03 00:00:00+05:30', null, 7),
  ('winners', 'Winner Announcement', 'Winners are announced after the Grand Finale.', null, null, 8)
) as v(key, title, description, starts_at, ends_at, sort_order)
where t.key = v.key;

update public.process_steps set description = 'Submit your verified team registration by 20 December 2026.' where step_no = 4;
update public.process_steps set description = 'Submit project details and your presentation (PPT / PDF) between 20 and 27 December 2026.' where step_no = 6;
update public.process_steps set description = 'Shortlisted teams demonstrate prototypes and pitch live at Sanjivani University on 3 January 2027.' where step_no = 8;

update public.faqs set answer =
  'Registration opens on 9 December 2026 and the registration deadline is 20 December 2026. Round 2 — Second Round (project and presentation submission): 20 to 27 December 2026. Round 3 — Grand Finale (Offline) at Sanjivani University: 3 January 2027.'
where question = 'What are the competition rounds and dates?';

-- Replace the earlier launch announcement with the revised timeline.
update public.announcements set
  title = 'Revised timeline — IEEE INNOVATE 2K26',
  body = 'Registration opens on 9 December 2026 and closes on 20 December 2026. The Second Round runs from 20 to 27 December 2026, and the Grand Finale (Offline) will be held at Sanjivani University on 3 January 2027. Registration fee per team: ₹349 for IEEE student member Team Leaders, ₹399 otherwise.',
  pinned = true,
  publish_at = now()
where title = 'Registrations are open for IEEE INNOVATE 2K26';

insert into public.announcements (title, body, category, audience, is_published, pinned, publish_at)
select 'Revised timeline — IEEE INNOVATE 2K26',
       'Registration opens on 9 December 2026 and closes on 20 December 2026. The Second Round runs from 20 to 27 December 2026, and the Grand Finale (Offline) will be held at Sanjivani University on 3 January 2027. Registration fee per team: ₹349 for IEEE student member Team Leaders, ₹399 otherwise.',
       'deadline', 'public', true, true, now()
where not exists (select 1 from public.announcements where title = 'Revised timeline — IEEE INNOVATE 2K26');
