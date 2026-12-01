-- Student member contacts shown on the Contact page, footer and Help & Support.
-- Editable in Admin -> Event settings -> Contact.
alter table public.event_settings add column student_contacts jsonb not null default '[]'::jsonb
  check (jsonb_typeof(student_contacts) = 'array');

update public.event_settings
set student_contacts = '[{"name": "Sakshi Rothe", "role": "Student Member", "email": "sakshi.rothe24@sanjivani.edu.in", "phone": "+91 84219 24276"}, {"name": "Swaraj Thanekar", "role": "Student Member", "email": "swaraj.thanekar24@sanjivani.edu.in", "phone": "+91 78219 09596"}, {"name": "Kalyani Kadam", "role": "Student Member", "email": null, "phone": "+91 80803 37913"}, {"name": "Niranjan Kadam", "role": "Student Member", "email": null, "phone": "+91 77099 71811"}, {"name": "Pranav Gaikwad", "role": "Student Member", "email": null, "phone": "+91 75176 94847"}]'::jsonb
where id = 1 and student_contacts = '[]'::jsonb;
