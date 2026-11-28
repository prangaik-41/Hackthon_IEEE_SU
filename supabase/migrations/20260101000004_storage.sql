-- =====================================================================
-- Storage buckets and object policies.
--   verification-documents/{user_id}/{uuid}.{ext}  private: owner + staff
--   project-files/{team_id}/{uuid}.{ext}           private: team + staff + assigned jury
--   public-assets/...                              public read, admin write
-- Bucket size/MIME limits are enforced by Supabase Storage itself.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('verification-documents', 'verification-documents', false, 5242880,
     array['application/pdf', 'image/jpeg', 'image/png']),
  ('project-files', 'project-files', false, 26214400,
     array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'application/vnd.ms-powerpoint',
           'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/msword',
           'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip']),
  ('public-assets', 'public-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_access_team_folder(p_folder text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_team uuid;
begin
  begin
    v_team := p_folder::uuid;
  exception when others then
    return false;
  end;
  return public.is_team_member(v_team) or public.is_staff() or public.is_assigned_jury_for_team(v_team);
end $$;

create or replace function public.can_upload_team_folder(p_folder text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_team uuid;
begin
  begin
    v_team := p_folder::uuid;
  exception when others then
    return false;
  end;
  return public.can_edit_project_content(v_team);
end $$;

revoke execute on function public.can_access_team_folder(text), public.can_upload_team_folder(text) from public;
grant execute on function public.can_access_team_folder(text), public.can_upload_team_folder(text), public.can_edit_project_content(uuid)
  to authenticated;

-- Verification documents (private student IDs)
create policy "verification docs: owner upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "verification docs: owner or staff read" on storage.objects for select to authenticated
  using (bucket_id = 'verification-documents'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));

-- Project files
create policy "project files: team upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'project-files' and public.can_upload_team_folder((storage.foldername(name))[1]));
create policy "project files: authorised read" on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and public.can_access_team_folder((storage.foldername(name))[1]));
create policy "project files: team delete" on storage.objects for delete to authenticated
  using (bucket_id = 'project-files' and public.can_upload_team_folder((storage.foldername(name))[1]));

-- Public assets
create policy "public assets: read" on storage.objects for select using (bucket_id = 'public-assets');
create policy "public assets: admin write" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-assets' and public.is_admin());
create policy "public assets: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'public-assets' and public.is_admin());
