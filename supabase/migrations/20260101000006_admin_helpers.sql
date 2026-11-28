-- Audit entries for administrative edits performed through RLS-protected tables
-- (settings, categories, content, announcements, templates).
create or replace function public.admin_log(p_action text, p_entity_type text, p_entity_id text, p_details jsonb default '{}'::jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  perform public.log_audit(p_action, p_entity_type, p_entity_id, null, coalesce(p_details, '{}'::jsonb));
end $$;

revoke execute on function public.admin_log(text, text, text, jsonb) from public, anon;
grant execute on function public.admin_log(text, text, text, jsonb) to authenticated, service_role;

-- Settings changes are always audited, whoever makes them.
create or replace function public.audit_settings_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_changed jsonb;
begin
  select coalesce(jsonb_object_agg(n.key, n.value), '{}'::jsonb) into v_changed
  from jsonb_each(to_jsonb(new)) n join jsonb_each(to_jsonb(old)) o using (key)
  where n.value is distinct from o.value and n.key not in ('updated_at', 'updated_by');
  if v_changed <> '{}'::jsonb then
    perform public.log_audit('settings.updated', 'event_settings', '1', null, v_changed);
  end if;
  return new;
end $$;
create trigger event_settings_audit after update on public.event_settings
  for each row execute function public.audit_settings_change();
