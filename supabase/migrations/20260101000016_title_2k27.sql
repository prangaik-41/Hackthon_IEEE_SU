-- 0016 · Event title renamed to IEEE INNOVATE 2K27 (team/certificate ID year stays 2026 so existing IDs stay valid).
update public.event_settings set event_title = 'IEEE INNOVATE 2K27' where id = 1;
update public.announcements set title = replace(title, '2K26', '2K27'), body = replace(body, '2K26', '2K27')
 where title like '%2K26%' or body like '%2K26%';
update public.faqs set question = replace(question, '2K26', '2K27'), answer = replace(answer, '2K26', '2K27')
 where question like '%2K26%' or answer like '%2K26%';
update public.email_templates set subject = replace(subject, '2K26', '2K27'), body_html = replace(body_html, '2K26', '2K27')
 where subject like '%2K26%' or body_html like '%2K26%';