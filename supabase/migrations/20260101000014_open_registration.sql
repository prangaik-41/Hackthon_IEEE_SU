-- 0014 · Registration opens for everyone now (early opening on 4 December 2026 IST).
-- Round 1 · Registration now runs 4 – 18 December 2026; all other dates are unchanged.

update public.event_settings set
  registration_open = true,
  registration_opens_at = '2026-12-04 00:00:00+05:30',
  registration_closes_at = coalesce(registration_closes_at, '2026-12-18 23:59:59+05:30')
where id = 1;

update public.competition_rounds set starts_at = '2026-12-04 00:00:00+05:30' where round_no = 1;

update public.timeline_events set
  title = 'Round 1 — Registration Opens',
  description = 'Registration is open for everyone: create your account, build your team of 2–4 innovators and start individual verification.',
  starts_at = '2026-12-04 00:00:00+05:30'
where key = 'registration_opening';

update public.process_steps
   set description = 'Submit your verified team registration by 18 December 2026.'
 where step_no = 4 and description like 'Submit your verified team registration between%';

update public.faqs
   set answer = replace(answer, 'Round 1 — Registration: 5 to 18 December 2026', 'Round 1 — Registration: 4 to 18 December 2026 (open now)')
 where question = 'What are the competition rounds and dates?';

-- Announce it (shown on the site and in the announcement line).
insert into public.announcements (title, body, category, audience, is_published, pinned, publish_at)
select 'Registrations are open for IEEE INNOVATE 2K26',
       'Team registration is now open for everyone until 18 December 2026. Create your account, form a team of 2–4 innovators, complete verification and pay the registration fee (₹349 for IEEE student member Team Leaders, ₹399 otherwise) from your dashboard.',
       'registration', 'public', true, true, now()
where not exists (select 1 from public.announcements where title = 'Registrations are open for IEEE INNOVATE 2K26');
