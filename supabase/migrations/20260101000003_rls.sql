-- =====================================================================
-- Row Level Security. Clients read through these policies; all writes to
-- competition state go through SECURITY DEFINER functions (0002).
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'event_settings','id_counters','users','participant_profiles','competition_categories','teams',
    'team_invitations','team_members','participant_verifications','verification_documents','projects',
    'project_files','project_submissions','competition_rounds','jury_members','jury_assignments',
    'evaluation_criteria','evaluations','evaluation_scores','results','announcements','notifications',
    'email_templates','email_outbox','sent_reminders','certificates','faqs','timeline_events',
    'process_steps','audit_logs','rate_limits']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Event settings: public read, admin write.
create policy event_settings_read on public.event_settings for select using (true);
create policy event_settings_admin_update on public.event_settings for update
  using (public.is_admin()) with check (public.is_admin());

-- Users
create policy users_read on public.users for select
  using (id = auth.uid() or public.is_staff() or public.shares_team_with(id));
create policy users_update_self on public.users for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Profiles: own, teammates, staff. Writes only via update_my_profile/apply_profile.
create policy profiles_read on public.participant_profiles for select
  using (user_id = auth.uid() or public.is_staff() or public.shares_team_with(user_id));

-- Categories & public content
create policy categories_read on public.competition_categories for select using (is_active or public.is_admin());
create policy categories_admin on public.competition_categories for all using (public.is_admin()) with check (public.is_admin());
create policy faqs_read on public.faqs for select using (is_active or public.is_admin());
create policy faqs_admin on public.faqs for all using (public.is_admin()) with check (public.is_admin());
create policy timeline_read on public.timeline_events for select using (is_active or public.is_admin());
create policy timeline_admin on public.timeline_events for all using (public.is_admin()) with check (public.is_admin());
create policy process_read on public.process_steps for select using (is_active or public.is_admin());
create policy process_admin on public.process_steps for all using (public.is_admin()) with check (public.is_admin());

-- Teams
create policy teams_read on public.teams for select
  using (public.is_team_member(id) or public.is_staff() or public.is_assigned_jury_for_team(id));
create policy team_members_read on public.team_members for select
  using (public.is_team_member(team_id) or public.is_staff());
create policy invitations_read on public.team_invitations for select
  using (public.is_team_member(team_id) or public.is_staff() or lower(email) = public.my_email());

-- Verification (Test 14: teammates see statuses, never documents)
create policy verifications_read on public.participant_verifications for select
  using (user_id = auth.uid() or public.is_staff() or public.shares_team_with(user_id));
create policy documents_read on public.verification_documents for select
  using (user_id = auth.uid() or public.is_staff());

-- Projects
create policy projects_read on public.projects for select
  using (public.is_team_member(team_id) or public.is_staff() or public.is_assigned_jury_for_project(id));
create policy project_files_read on public.project_files for select
  using (exists (select 1 from public.projects p where p.id = project_id
                 and (public.is_team_member(p.team_id) or public.is_staff() or public.is_assigned_jury_for_project(p.id))));
create policy project_submissions_read on public.project_submissions for select
  using (exists (select 1 from public.projects p where p.id = project_id
                 and (public.is_team_member(p.team_id) or public.is_staff() or public.is_assigned_jury_for_project(p.id))));

-- Rounds & criteria are visible (criteria power the public evaluation section)
create policy rounds_read on public.competition_rounds for select using (is_active or public.is_admin());
create policy rounds_admin on public.competition_rounds for all using (public.is_admin()) with check (public.is_admin());
create policy criteria_read on public.evaluation_criteria for select using (is_active or public.is_admin());
create policy criteria_admin on public.evaluation_criteria for all using (public.is_admin()) with check (public.is_admin());

-- Jury (Test 9: jury only sees own assignments)
create policy jury_members_read on public.jury_members for select using (user_id = auth.uid() or public.is_admin());
create policy jury_members_admin on public.jury_members for update using (public.is_admin()) with check (public.is_admin());
create policy jury_assignments_read on public.jury_assignments for select using (jury_user_id = auth.uid() or public.is_admin());
create policy evaluations_read on public.evaluations for select
  using (jury_user_id = auth.uid() or public.is_admin()
         or ((public.settings()).jury_can_view_other_scores and public.is_assigned_jury_for_project(project_id)));
create policy evaluation_scores_read on public.evaluation_scores for select
  using (exists (select 1 from public.evaluations e where e.id = evaluation_id
                 and (e.jury_user_id = auth.uid() or public.is_admin()
                      or ((public.settings()).jury_can_view_other_scores and public.is_assigned_jury_for_project(e.project_id)))));

-- Results (Test 11: hidden until published)
create policy results_read on public.results for select
  using (public.is_admin() or (is_published and (public.settings()).results_published));

-- Announcements: scheduled publishing via publish_at
create policy announcements_read on public.announcements for select
  using (public.is_admin() or (is_published and publish_at <= now() and (
    audience = 'public'
    or (audience = 'participants' and public.my_team_id() is not null)
    or (audience = 'leaders' and exists (select 1 from public.team_members where user_id = auth.uid() and role = 'leader'))
    or (audience = 'jury' and public.is_jury())
    or (audience = 'staff' and public.is_staff()))));
create policy announcements_admin on public.announcements for all using (public.is_admin()) with check (public.is_admin());

-- Notifications: own only; can mark read
create policy notifications_read on public.notifications for select using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Certificates
create policy certificates_read on public.certificates for select using (user_id = auth.uid() or public.is_admin());

-- Audit: admins, and team members see their own team's trail
create policy audit_read on public.audit_logs for select
  using (public.is_admin() or (team_id is not null and public.is_team_member(team_id)));

-- Email templates & outbox: admins
create policy email_templates_admin on public.email_templates for all using (public.is_admin()) with check (public.is_admin());
create policy email_outbox_admin on public.email_outbox for select using (public.is_admin());

-- id_counters, rate_limits, sent_reminders: no client access (functions only).

-- Column-level hardening for the only directly-updatable tables
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke update on public.users from anon, authenticated;
grant update (full_name) on public.users to authenticated;
revoke insert, update, delete on public.teams, public.team_members, public.team_invitations,
  public.participant_profiles, public.participant_verifications, public.verification_documents,
  public.projects, public.project_files, public.project_submissions, public.jury_assignments,
  public.evaluations, public.evaluation_scores, public.results, public.certificates, public.audit_logs,
  public.id_counters, public.rate_limits, public.sent_reminders, public.email_outbox
  from anon, authenticated;

-- Invitation token hashes are never readable by clients (prevents teammates from
-- acting on someone else's invitation link).
revoke select on public.team_invitations from anon, authenticated;
grant select (id, team_id, slot, invited_by, full_name, email, mobile, college, department, academic_year,
  student_id, linkedin_url, status, expires_at, sent_count, last_sent_at, responded_at, response_note,
  accepted_user_id, created_at) on public.team_invitations to authenticated;

-- ---------- Function privileges ----------
revoke execute on all functions in schema public from public, anon, authenticated;

-- RLS helpers (must be callable by every role that queries tables)
grant execute on function
  public.current_app_role(), public.is_super_admin(), public.is_admin(), public.is_staff(), public.is_jury(),
  public.my_email(), public.my_team_id(), public.is_team_member(uuid), public.is_team_leader(uuid),
  public.shares_team_with(uuid), public.is_assigned_jury_for_project(uuid), public.is_assigned_jury_for_team(uuid),
  public.settings(), public.registration_window_open(), public.normalize_enrollment(text), public.clean(jsonb, text)
to anon, authenticated;

-- Public (anonymous) RPCs
grant execute on function
  public.get_invitation(text), public.decline_invitation(uuid, text, text), public.verify_certificate(text),
  public.public_team_info(text), public.public_projects(text, uuid), public.public_project(uuid),
  public.public_results(), public.check_rate_limit(text, integer, integer)
to anon, authenticated;

-- Authenticated RPCs (each checks role / ownership internally)
grant execute on function
  public.create_team(jsonb, jsonb, jsonb), public.admin_create_team(text, jsonb), public.update_team_info(uuid, jsonb),
  public.create_invitation(uuid, integer, jsonb, text), public.resend_invitation(uuid, text), public.cancel_invitation(uuid),
  public.my_pending_invitations(), public.accept_invitation(uuid, jsonb, boolean),
  public.remove_team_member(uuid, uuid, text), public.leave_team(uuid), public.admin_set_member_changes(uuid, boolean),
  public.update_my_profile(jsonb), public.register_verification_document(text, text, text, bigint, text),
  public.review_verification_document(uuid, text, text, text), public.team_eligibility(uuid),
  public.submit_team_registration(uuid), public.admin_review_team(uuid, text, text),
  public.save_project(uuid, jsonb), public.register_project_file(uuid, text, text, text, text, bigint),
  public.delete_project_file(uuid), public.submit_project(uuid), public.admin_update_project(uuid, jsonb),
  public.admin_assign_jury(uuid, uuid, uuid), public.admin_unassign_jury(uuid), public.applicable_criteria(uuid),
  public.save_evaluation(uuid, jsonb, text, boolean, boolean, text, boolean), public.admin_reopen_evaluation(uuid),
  public.project_rankings(uuid), public.admin_upsert_result(uuid, integer, text, uuid), public.admin_delete_result(uuid),
  public.admin_publish_results(boolean), public.issue_certificates(uuid, public.certificate_type, text, uuid[]),
  public.revoke_certificate(uuid, text), public.admin_stats(), public.admin_set_user_role(uuid, public.app_role, jsonb),
  public.admin_set_user_active(uuid, boolean)
to authenticated;

grant execute on all functions in schema public to service_role;
