-- Event branding: IEEE INNOVATE 2026 — Section-Level Project Exhibition & Innovation Pitch
alter table public.event_settings add column event_subtitle text not null default 'Section-Level Project Exhibition & Innovation Pitch';
alter table public.event_settings alter column event_title set default 'IEEE INNOVATE 2026';
update public.event_settings
set event_title = 'IEEE INNOVATE 2026', event_subtitle = 'Section-Level Project Exhibition & Innovation Pitch'
where id = 1 and event_title = 'Project Exhibition & Innovation Pitch';
