-- =====================================================================
-- Three-round format (Online → PPT Submission → Offline), competition stage
-- tracker, previous IEEE SB Sanjivani University events and social links.
-- =====================================================================

-- Current competition stage shown on the homepage tracker:
-- 0 Registration · 1 Round 1 Online · 2 Round 2 PPT Submission · 3 Round 3 Offline · 4 Results
alter table public.event_settings add column current_stage smallint not null default 0 check (current_stage between 0 and 4);

update public.event_settings
set social_links = jsonb_build_object(
  'linkedin', 'https://www.linkedin.com/company/sanjivani-ieee/',
  'instagram', 'https://www.instagram.com/ieee_sanjivani_university/') || social_links
where id = 1;

-- ---------- Rounds ----------
alter table public.competition_rounds add column round_no smallint check (round_no between 1 and 9);
alter table public.competition_rounds add column mode text check (mode in ('online', 'submission', 'offline'));
alter table public.competition_rounds add column venue text;

delete from public.competition_rounds r
where r.name in ('Screening Round', 'Final Exhibition & Innovation Pitch')
  and not exists (select 1 from public.jury_assignments j where j.round_id = r.id)
  and not exists (select 1 from public.evaluation_criteria c where c.round_id = r.id);

insert into public.competition_rounds (round_no, name, mode, description, sort_order, venue) values
  (1, 'Round 1 — Online Round', 'online', 'The first round is conducted online. Verified teams take part remotely; details and instructions are announced by the organizing committee.', 1, 'Online'),
  (2, 'Round 2 — PPT Submission', 'submission', 'Teams submit their project presentation (PPT / PDF) with the project details through the platform for jury evaluation and shortlisting.', 2, 'Online submission'),
  (3, 'Round 3 — Offline Exhibition & Innovation Pitch', 'offline', 'Shortlisted teams demonstrate their prototypes and pitch to the expert jury in person at Sanjivani University.', 3, 'Sanjivani University');

-- ---------- Process & timeline reflect the three rounds ----------
update public.process_steps p set title = v.title, description = v.description, icon = v.icon
from (values
  (1, 'Create Your Account', 'Sign up with your institutional email address and verify it.', 'UserPlus'),
  (2, 'Build Your Four-Member Team', 'The Team Leader creates the team and invites exactly three members.', 'Users'),
  (3, 'Complete Individual Verification', 'Every innovator verifies their email and uploads institutional proof.', 'ShieldCheck'),
  (4, 'Register Your Project', 'Describe the problem, your solution and the technology behind it.', 'ClipboardList'),
  (5, 'Round 1 — Online Round', 'The first competition round is conducted online.', 'Globe2'),
  (6, 'Round 2 — PPT Submission', 'Submit your project presentation and documents for jury evaluation.', 'Presentation'),
  (7, 'Shortlisting', 'The jury evaluates submissions and shortlists teams for the offline round.', 'ListChecks'),
  (8, 'Round 3 — Offline Exhibition & Pitch', 'Shortlisted teams demonstrate prototypes and pitch live at Sanjivani University.', 'Building2'),
  (9, 'Results Announcement', 'Official results are published on the platform.', 'Trophy')
) as v(step_no, title, description, icon)
where p.step_no = v.step_no;

delete from public.timeline_events where key in ('screening', 'innovation_pitch');
update public.timeline_events set title = 'Round 2 — PPT Submission Deadline', description = 'Last date to submit the project presentation and documents.', sort_order = 5 where key = 'submission_deadline';
update public.timeline_events set title = 'Round 3 — Offline Exhibition & Innovation Pitch', description = 'Shortlisted teams present at Sanjivani University.', sort_order = 7 where key = 'final_exhibition';
update public.timeline_events set sort_order = 6, description = 'Teams qualifying for the offline round are announced.' where key = 'shortlist';
update public.timeline_events set sort_order = 8 where key = 'winners';
insert into public.timeline_events (key, title, description, sort_order) values
  ('round1_online', 'Round 1 — Online Round', 'The online round for verified teams.', 4)
on conflict (key) do nothing;

-- ---------- Previous events of the IEEE Student Branch ----------
create table public.past_events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  title text not null,
  event_date date,
  date_label text,
  category text,
  mode text,
  venue text,
  summary text not null default '',
  highlights text,
  guests text,
  cover_image text,
  gallery text[] not null default '{}',
  source_url text check (source_url is null or source_url ~* '^https://'),
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger past_events_touch before update on public.past_events for each row execute function public.touch_updated_at();
alter table public.past_events enable row level security;
create policy past_events_read on public.past_events for select using (is_active or public.is_admin());
create policy past_events_admin on public.past_events for all using (public.is_admin()) with check (public.is_admin());

-- Seeded from the branch's public LinkedIn page (https://www.linkedin.com/company/sanjivani-ieee/).
insert into public.past_events (slug, title, event_date, date_label, category, mode, venue, summary, highlights, guests, cover_image, gallery, source_url, is_featured, sort_order) values
  ('ieee-day-2026', 'IEEE Day 2026 & SDG Club Inauguration', '2026-10-06', '6 October 2026', 'Celebration', 'Offline', 'Sanjivani University – School of Engineering & Technology', 'IEEE Day 2026 marked the beginning of a new year of learning, leadership, collaboration and impact — with the felicitation of new IEEE members and the inauguration of the IEEE SDG Club.', 'Felicitation of new IEEE members
Inauguration of the SDG Club
Interaction on physics, scientific curiosity and real-world applications', 'Dr. Sougata Chatterjee (Guest); Hon''ble Shri Amit Kolhe – President, Sanjivani University; Dr Ajaykumar Thakur – Vice Chancellor; Dr Kavitha Rani Paramasivan – Dean, SET & Faculty Advisor, IEEE; Dr. Vinod R. Malkar – Dean, Online Education; Dr. Devyani Jadhav Bhamare – HOD, AI-ML; Tanay Ghosh – IEEE Counselor & Student Coordinator', '/events/ieee-day-2026-1.jpg', array['/events/ieee-day-2026-1.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7514374812480401410/', true, 1),
  ('sdg-club-pre-launch', 'IEEE SDG Club – Pre-Launch Session', '2026-09-28', '28 September 2026', 'Club Launch', 'Offline', 'Seminar Hall 101, Sanjivani University', 'A pre-launch session of the IEEE SDG Club on the United Nations Sustainable Development Goals and how students can contribute toward a more sustainable future.', 'Connect · Learn · Grow · Make an Impact
Student initiatives aligned with the UN SDGs', 'Dr Kavitha Rani Paramasivan – Dean, School of Engineering & Technology and Faculty Advisor, IEEE Student Branch', '/events/sdg-prelaunch-1.jpg', array['/events/sdg-prelaunch-1.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7508915126649925635/', false, 2),
  ('ieee-coding-challenge-2026', 'IEEE Coding Challenge 2026', '2026-09-23', '23 September 2026', 'Competition', 'Offline', 'Sanjivani University – School of Engineering & Technology', 'A competitive, learning-focused coding challenge that tested participants'' coding, logical thinking and problem-solving skills under time constraints.', 'Timed problem-solving rounds
Critical thinking under pressure
Organised by the IEEE Student Branch committee', 'Dr. Vinod R. Malkar – Dean, School of Online Education & Distance Learning (Guest); Dr Kavitha Rani Paramasivan – Dean, SET & Faculty Advisor; Dr. Devyani Jadhav Bhamare – HoD AIML & Branch Counsellor; Dr. Tanay Ghosh – Event Coordinator', '/events/coding-challenge-team-1.jpg', array['/events/coding-challenge-team-1.jpg', '/events/coding-challenge-2026-1.jpg', '/events/coding-challenge-team-5.jpg', '/events/coding-challenge-team-2.jpg', '/events/coding-challenge-team-3.jpg', '/events/coding-challenge-team-4.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7508561163459395584/', true, 3),
  ('engineers-day-2026', 'Engineer''s Day 2026', '2026-09-15', '15 September 2026', 'Celebration', 'Offline', 'Sanjivani University', 'A tribute to Bharat Ratna Sir M. Visvesvaraya, celebrating the spirit of engineering — innovation, problem-solving, creativity and nation-building.', 'Innovate · Build · Shape a Better Tomorrow', null, '/events/engineers-day-1.jpg', array['/events/engineers-day-1.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7505551779607126017/', false, 4),
  ('physical-ai-expert-talk', 'Expert Talk: Physical AI – Bringing Intelligence into the Physical World', null, 'July 2026', 'Expert Talk', 'Offline', 'Sanjivani University', 'An insightful session on Physical AI, machine learning, intelligent systems, IoT, vehicle dynamics, Industry 4.0 and the future of intelligent robotics.', 'Physical AI & intelligent robotics
IoT, vehicle dynamics and Industry 4.0
Real-world applications of AI-powered physical systems', 'Jaydeep Ashtekar – Assistant Professor, Mechanical Engineering & Researcher (Speaker); Shri Amit Kolhe – President; Dr A G Thakur – Vice Chancellor; Dr Kavitha Rani Paramasivan – Dean, SET; Dr. Devyani Bhamare – HoD AIML', '/events/physical-ai-talk-1.jpg', array['/events/physical-ai-talk-1.jpg', '/events/physical-ai-talk-2.jpg', '/events/physical-ai-talk-3.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7482499495641944065/', true, 5),
  ('ieee-talk-series-membership', 'IEEE Talk Series: IEEE Student Membership Benefits', null, 'July 2026', 'Talk Series', 'Offline', 'Sanjivani University', 'An engaging session on the benefits of IEEE membership — global networking, technical resources, leadership opportunities, professional development and career growth.', 'Global IEEE networking
Access to technical resources
Leadership & career growth', 'Dr. Vinit Kotak – Professor, Shah & Anchor Kutchhi Engineering College; Chair, IEEE Blockchain Group (Maharashtra Section) (Speaker)', '/events/ieee-talk-series-1.jpg', array['/events/ieee-talk-series-1.jpg', '/events/ieee-talk-series-3.jpg', '/events/ieee-talk-series-2.jpg', '/events/ieee-talk-series-4.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7482493527264792576/', true, 6),
  ('ai-workforce-revolution', 'AI Workforce Revolution: Job Loss Crisis or Innovation Boom?', '2026-03-31', '31 March 2026', 'Expert Panel', 'Online', 'Google Meet & YouTube Live', 'An expert talk and global panel on how Generative, Agentic and Anthropic AI are transforming the future of jobs, in collaboration with the School of Engineering & Technology.', 'AI will not replace humans — people who use AI well will lead
Prompt engineering, problem-solving and communication skills
Cloud, LLMs and hands-on learning through hackathons
Ethical, human-centred and responsible innovation', 'Mr. Mahanaaryaman Scindia & Mr. Suryansh Rana (Co-Founders, Ethara AI | Kubhera AI); panel: Ms. Shanthi Venkatraman (HCL Tech), Mr. Rajendra Giri (AWS Singapore), Ms. Shametha K G (JP Morgan Chase), Dr. C. S. Raghuvanshi (Amity University Gwalior), Mr. Henrich P (GenLab), Mr. Subham Gorai (Ethara AI)', '/events/ai-workforce-revolution-1.jpg', array['/events/ai-workforce-revolution-1.jpg', '/events/ai-workforce-revolution-2.jpg', '/events/ai-workforce-revolution-3.jpg', '/events/ai-workforce-revolution-4.jpg', '/events/ai-workforce-revolution-5.jpg']::text[], 'https://www.linkedin.com/feed/update/urn:li:activity:7445157605385297920/', true, 7)
on conflict (slug) do nothing;
