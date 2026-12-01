-- 0011 · Flexible team size: every team has 2 to 4 student innovators
-- (one Team Leader plus 1–3 invited members). Both limits are configurable
-- by administrators within 2..4 and are enforced server-side.

alter table public.event_settings drop constraint if exists event_settings_team_size_check;
alter table public.event_settings add column if not exists min_team_size smallint not null default 2;
alter table public.event_settings alter column team_size set default 4;
update public.event_settings set team_size = 4, min_team_size = 2 where id = 1;
alter table public.event_settings drop constraint if exists event_settings_team_size_range;
alter table public.event_settings add constraint event_settings_team_size_range
  check (min_team_size between 2 and 4 and team_size between 2 and 4 and min_team_size <= team_size);
comment on column public.event_settings.team_size is 'Maximum team size (Team Leader included), 2..4.';
comment on column public.event_settings.min_team_size is 'Minimum team size (Team Leader included), 2..4.';

update public.process_steps
   set title = 'Build Your Team (2–4 Members)',
       description = 'The Team Leader creates the team and invites one to three members.'
 where title = 'Build Your Four-Member Team';

update public.timeline_events set description = 'Last date to complete team registration (2–4 members).'
 where key = 'registration_closing' and description = 'Last date to complete four-member team registration.';
update public.timeline_events set description = 'Every team member must complete individual verification.'
 where key = 'verification_deadline' and description = 'All four members must complete individual verification.';

update public.faqs
   set answer = 'Every team must have 2 to 4 student innovators: one Team Leader plus one to three Team Members.'
 where question = 'What is the team size?'
   and answer = 'Every team must have exactly four student innovators: one Team Leader and three Team Members.';
update public.faqs
   set answer = 'No. Registrations are accepted only for verified teams of 2 to 4 student innovators.'
 where question = 'Is individual participation allowed?'
   and answer = 'No. Registrations are accepted only for complete, verified four-member teams.';

update public.email_templates
   set body_html = replace(body_html, 'create a four-member team', 'create a team of 2–4 innovators')
 where key = 'account_verified';
update public.email_templates
   set description = 'All team members verified.',
       body_html = replace(body_html, 'All four innovators in your team are verified.', 'All innovators in your team are verified.')
 where key = 'team_fully_verified';


create or replace function public.compute_team_status(p_team uuid) returns public.team_status
language plpgsql stable security definer set search_path = public as $$
declare
  s public.event_settings := public.settings();
  v_members int; v_pending int; v_verified int;
begin
  select count(*) into v_members from public.team_members where team_id = p_team;
  select count(*) into v_pending from public.team_invitations
    where team_id = p_team and status = 'pending' and expires_at > now();
  select count(*) into v_verified
    from public.team_members tm join public.participant_verifications pv on pv.user_id = tm.user_id
    where tm.team_id = p_team and pv.email_status = 'verified'
      and (not s.require_institutional_verification or pv.institution_status = 'approved');
  -- Outstanding invitations must be accepted, declined or cancelled first.
  if v_pending > 0 then
    if v_members <= 1 then return 'invitation_pending'; end if;
    return 'awaiting_member_confirmation';
  end if;
  -- Too few members and nobody invited: the leader still has to build the team.
  if v_members < s.min_team_size then return 'draft'; end if;
  -- Between the minimum and maximum team size: individual verification decides.
  if v_verified = v_members then return 'fully_verified'; end if;
  if v_verified > 0 then return 'partially_verified'; end if;
  return 'verification_pending';
end $$;

create or replace function public.recompute_team_status(p_team uuid, p_reset boolean default false) returns public.team_status
language plpgsql security definer set search_path = public as $$
declare v_old public.team_status; v_new public.team_status; v_leader uuid;
begin
  perform public.expire_team_invitations(p_team);
  select status, leader_id into v_old, v_leader from public.teams where id = p_team for update;
  if not found then return null; end if;
  if v_old in ('rejected', 'requires_correction') or (v_old in ('registration_submitted', 'approved') and not p_reset) then
    return v_old;
  end if;
  v_new := public.compute_team_status(p_team);
  if v_new is distinct from v_old then
    update public.teams set status = v_new where id = p_team;
    perform public.log_audit('team.status_changed', 'team', p_team::text, p_team,
      jsonb_build_object('from', v_old, 'to', v_new));
    if v_new = 'fully_verified' then
      perform public.notify(v_leader, 'team', 'Your team is fully verified',
        'All team members are verified. You can now submit your team registration.', '/dashboard/team',
        'team_fully_verified', '{}'::jsonb);
    end if;
  end if;
  return v_new;
end $$;

create or replace function public.team_eligibility(p_team uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  s public.event_settings := public.settings();
  v_require boolean := s.require_institutional_verification;
  v_members int; v_leaders int; v_pending int; v_email int; v_inst int; v_issues text[] := '{}';
begin
  if not (public.is_team_member(p_team) or public.is_staff()) then
    raise exception 'You do not have access to this team.';
  end if;
  select count(*), count(*) filter (where role = 'leader') into v_members, v_leaders
    from public.team_members where team_id = p_team;
  select count(*) into v_pending from public.team_invitations
    where team_id = p_team and status = 'pending' and expires_at > now();
  select count(*) filter (where pv.email_status = 'verified'),
         count(*) filter (where pv.institution_status = 'approved')
    into v_email, v_inst
    from public.team_members tm join public.participant_verifications pv on pv.user_id = tm.user_id
    where tm.team_id = p_team;
  if v_members < s.min_team_size or v_members > s.team_size then
    v_issues := v_issues || format('The team has %s member(s); a team needs %s to %s student innovators.',
      v_members, s.min_team_size, s.team_size);
  end if;
  if v_leaders <> 1 then v_issues := v_issues || 'Exactly one Team Leader is required.'::text; end if;
  if v_pending > 0 then
    v_issues := v_issues || format('%s invitation(s) are still awaiting a response. They must be accepted or cancelled.', v_pending);
  end if;
  if v_email < v_members then
    v_issues := v_issues || format('%s of %s members have verified their email.', v_email, v_members);
  end if;
  if v_require and v_inst < v_members then
    v_issues := v_issues || format('%s of %s institutional identities are approved.', v_inst, v_members);
  end if;
  return jsonb_build_object(
    'members', v_members, 'leaders', v_leaders, 'pending_invitations', v_pending,
    'emails_verified', v_email, 'institutions_approved', v_inst,
    'institutional_required', v_require,
    'min_team_size', s.min_team_size, 'max_team_size', s.team_size,
    'eligible', coalesce(array_length(v_issues, 1), 0) = 0,
    'issues', to_jsonb(v_issues));
end $$;

create or replace function public.create_invitation_internal(
  p_team uuid, p_slot int, p jsonb, p_token_hash text, p_actor uuid
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(public.clean(p, 'email'));
  v_student text := public.normalize_enrollment(p ->> 'student_id');
  v_mobile text := regexp_replace(coalesce(public.clean(p, 'mobile'), ''), '[^0-9+ ]', '', 'g');
  v_id uuid;
  v_existing_user uuid;
  v_team public.teams;
begin
  select * into v_team from public.teams where id = p_team;
  if p_slot is null or p_slot not between 2 and 4 then
    raise exception 'Invalid member slot. Members occupy slots 2, 3 and 4.';
  end if;
  if p_slot > (public.settings()).team_size then
    raise exception 'A team can have at most % student innovators.', (public.settings()).team_size;
  end if;
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid invitation token.';
  end if;
  if v_email is null or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Member %: a valid email address is required.', p_slot;
  end if;
  if public.clean(p, 'full_name') is null or v_mobile !~ '^\+?[0-9 ]{10,16}$' or public.clean(p, 'college') is null
     or public.clean(p, 'department') is null or public.clean(p, 'academic_year') is null or v_student is null then
    raise exception 'Member %: full name, valid mobile number, college, department, academic year and student ID are required.', p_slot;
  end if;
  if exists (select 1 from public.team_members where team_id = p_team and slot = p_slot) then
    raise exception 'Member slot % is already filled.', p_slot;
  end if;
  if exists (select 1 from public.team_invitations where team_id = p_team and slot = p_slot and status = 'pending' and expires_at > now()) then
    raise exception 'Member slot % already has a pending invitation. Cancel it before inviting someone else.', p_slot;
  end if;
  if exists (select 1 from public.team_invitations where team_id = p_team and lower(email) = v_email and status = 'pending' and expires_at > now()) then
    raise exception '% has already been invited to this team.', v_email;
  end if;

  select id into v_existing_user from public.users where lower(email) = v_email;
  if v_existing_user is not null then
    if exists (select 1 from public.team_members where user_id = v_existing_user) then
      raise exception '% is already a member of a team. A participant can belong to only one team.', v_email;
    end if;
    if (select role from public.users where id = v_existing_user) <> 'participant' then
      raise exception '% belongs to an organizer or jury account and cannot participate.', v_email;
    end if;
  end if;
  if exists (
    select 1 from public.participant_profiles pp join public.users u on u.id = pp.user_id
    where pp.enrollment_no = v_student and lower(u.email) <> v_email
  ) then
    raise exception 'Student ID % is already registered to another participant.', v_student;
  end if;
  if exists (
    select 1 from public.team_invitations
    where team_id = p_team and status = 'pending' and expires_at > now()
      and public.normalize_enrollment(student_id) = v_student
  ) then
    raise exception 'Student ID % is already used by another invitation in this team.', v_student;
  end if;

  begin
    insert into public.team_invitations (
      team_id, slot, invited_by, full_name, email, mobile, college, department, academic_year,
      student_id, linkedin_url, token_hash, expires_at)
    values (
      p_team, p_slot, p_actor, public.clean(p, 'full_name'), v_email, v_mobile, public.clean(p, 'college'),
      public.clean(p, 'department'), public.clean(p, 'academic_year'), v_student, public.clean(p, 'linkedin_url'),
      p_token_hash, now() + make_interval(days => (public.settings()).invitation_expiry_days))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'A pending invitation already exists for slot % or for %.', p_slot, v_email;
  end;

  perform public.log_audit('invitation.sent', 'team_invitation', v_id::text, p_team,
    jsonb_build_object('slot', p_slot, 'email', v_email));
  if v_existing_user is not null then
    perform public.notify(v_existing_user, 'invitation', 'Team invitation received',
      format('You have been invited to join team "%s" (%s).', v_team.name, v_team.team_code), '/dashboard');
  end if;
  return v_id;
end $$;

create or replace function public.create_team_core(
  p_leader uuid, p_team jsonb, p_leader_profile jsonb, p_invites jsonb, p_actor uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s public.event_settings := public.settings();
  v_team public.teams;
  v_code text;
  v_inv jsonb;
  v_category uuid := nullif(p_team ->> 'category_id', '')::uuid;
  v_name text := regexp_replace(coalesce(trim(p_team ->> 'name'), ''), '\s+', ' ', 'g');
  v_invites jsonb := coalesce(p_invites, '[]'::jsonb);
  v_inv_ids jsonb := '[]'::jsonb;
  v_id uuid;
begin
  if (select role from public.users where id = p_leader) <> 'participant' then
    raise exception 'Organizer and jury accounts cannot register as participants.';
  end if;
  if exists (select 1 from public.team_members where user_id = p_leader) then
    raise exception 'You are already a member of a team. A participant can belong to only one team.';
  end if;
  if length(v_name) not between 3 and 60 then
    raise exception 'Team name must be between 3 and 60 characters.';
  end if;
  if public.clean(p_team, 'college') is null or public.clean(p_team, 'department') is null
     or public.clean(p_team, 'academic_year') is null then
    raise exception 'College / university, department and academic year are required.';
  end if;
  if v_category is not null and not exists (select 1 from public.competition_categories where id = v_category and is_active) then
    raise exception 'The selected competition category is not available.';
  end if;
  if v_category is null and exists (select 1 from public.competition_categories where is_active) then
    raise exception 'Please select a competition category.';
  end if;
  if exists (select 1 from public.teams where lower(trim(name)) = lower(v_name)) then
    raise exception 'The team name "%" is already taken.', v_name;
  end if;
  if jsonb_typeof(v_invites) <> 'array' or jsonb_array_length(v_invites) > s.team_size - 1 then
    raise exception 'A team can invite at most % members (maximum team size %).', s.team_size - 1, s.team_size;
  end if;
  if (select count(distinct lower(e ->> 'email')) from jsonb_array_elements(v_invites) e) <> jsonb_array_length(v_invites) then
    raise exception 'Each team member must have a different email address.';
  end if;
  if exists (select 1 from jsonb_array_elements(v_invites) e join public.users u on u.id = p_leader
             where lower(e ->> 'email') = lower(u.email)) then
    raise exception 'You cannot invite yourself; the team creator is already the Team Leader.';
  end if;

  if p_leader_profile is not null then
    perform public.apply_profile(p_leader, p_leader_profile, true);
  end if;

  v_code := public.next_code('team', s.team_id_prefix, s.edition_year);
  begin
    insert into public.teams (team_code, name, category_id, college, department, academic_year, description, leader_id)
    values (v_code, v_name, v_category, public.clean(p_team, 'college'), public.clean(p_team, 'department'),
            public.clean(p_team, 'academic_year'), public.clean(p_team, 'description'), p_leader)
    returning * into v_team;
  exception when unique_violation then
    raise exception 'The team name "%" is already taken.', v_name;
  end;
  begin
    insert into public.team_members (team_id, user_id, role, slot) values (v_team.id, p_leader, 'leader', 1);
  exception when unique_violation then
    raise exception 'You are already a member of a team. A participant can belong to only one team.';
  end;

  perform public.log_audit('team.created', 'team', v_team.id::text, v_team.id,
    jsonb_build_object('team_code', v_code, 'name', v_name, 'created_by', p_actor));
  perform public.log_audit('member.added', 'team_member', p_leader::text, v_team.id,
    jsonb_build_object('role', 'leader', 'slot', 1));

  for v_inv in select * from jsonb_array_elements(v_invites) loop
    v_id := public.create_invitation_internal(v_team.id, (v_inv ->> 'slot')::int, v_inv, v_inv ->> 'token_hash', p_actor);
    v_inv_ids := v_inv_ids || public.invitation_payload(v_id);
  end loop;

  perform public.recompute_team_status(v_team.id);
  perform public.notify(p_leader, 'team', 'Team created',
    format('Team "%s" was created. Your Team ID is %s.', v_name, v_code), '/dashboard/team',
    'team_created', jsonb_build_object('team_name', v_name, 'team_code', v_code));
  return jsonb_build_object('team_id', v_team.id, 'team_code', v_code, 'invitations', v_inv_ids);
end $$;

create or replace function public.leave_team(p_team_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m public.team_members; v_team public.teams;
begin
  select * into m from public.team_members where team_id = p_team_id and user_id = auth.uid();
  if not found then raise exception 'You are not a member of this team.'; end if;
  if m.role = 'leader' then raise exception 'The Team Leader cannot leave the team. Contact the organizers.'; end if;
  if not public.member_changes_allowed(p_team_id) then
    raise exception 'Member changes are closed. Contact the organizers.';
  end if;
  select * into v_team from public.teams where id = p_team_id for update;
  delete from public.team_members where id = m.id;
  perform public.log_audit('member.left', 'team_member', auth.uid()::text, p_team_id, jsonb_build_object('slot', m.slot));
  perform public.notify(v_team.leader_id, 'team', 'A member left your team',
    'A team member left. Invite a replacement if your team is now below the minimum team size.', '/dashboard/team');
  perform public.recompute_team_status(p_team_id, true);
end $$;

create or replace function public.submit_project(p_project_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  pr public.projects; t public.teams; s public.event_settings := public.settings();
  v_missing text[] := '{}'; k text; v_code text; v_version int; v_files jsonb;
begin
  select * into pr from public.projects where id = p_project_id for update;
  if not found then raise exception 'Project not found.'; end if;
  if not (public.is_team_leader(pr.team_id) or (not s.leader_only_project_submission and public.is_team_member(pr.team_id))) then
    raise exception 'Only the Team Leader can submit the final project.';
  end if;
  select * into t from public.teams where id = pr.team_id;
  if s.require_team_approval_for_project and t.status <> 'approved' then
    raise exception 'Your team registration must be approved by the organizers before project submission.';
  end if;
  if t.status not in ('registration_submitted', 'approved') then
    raise exception 'Submit your verified team registration before submitting the project.';
  end if;
  perform public.assert_project_editable(pr);
  if coalesce(pr.title, '') = '' then v_missing := v_missing || 'project title'::text; end if;
  if pr.problem_statement is null then v_missing := v_missing || 'problem statement'::text; end if;
  if pr.proposed_solution is null then v_missing := v_missing || 'proposed solution'::text; end if;
  if pr.abstract is null then v_missing := v_missing || 'abstract'::text; end if;
  if pr.methodology is null then v_missing := v_missing || 'technical methodology'::text; end if;
  if pr.development_stage is null then v_missing := v_missing || 'development stage'::text; end if;
  if pr.category_id is null and exists (select 1 from public.competition_categories where is_active) then
    v_missing := v_missing || 'category'::text;
  end if;
  foreach k in array s.required_project_files loop
    if not exists (select 1 from public.project_files where project_id = pr.id and kind = k) then
      v_missing := v_missing || (k || ' file');
    end if;
  end loop;
  if array_length(v_missing, 1) > 0 then
    raise exception 'Complete the following before submitting: %.', array_to_string(v_missing, ', ');
  end if;
  v_version := pr.current_version + 1;
  v_code := coalesce(pr.submission_code, public.next_code('submission', s.submission_id_prefix, s.edition_year));
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'file_name', file_name, 'path', storage_path,
                  'mime', mime_type, 'size', size_bytes) order by kind, created_at), '[]'::jsonb)
    into v_files from public.project_files where project_id = pr.id;
  insert into public.project_submissions (project_id, version, submitted_by, snapshot, files)
  values (pr.id, v_version, auth.uid(),
          to_jsonb(pr) - array['status', 'edit_unlocked', 'is_public', 'public_summary', 'status_note'], v_files);
  update public.projects set status = 'submitted', current_version = v_version, submission_code = v_code,
    first_submitted_at = coalesce(first_submitted_at, now()), last_submitted_at = now(), edit_unlocked = false
  where id = pr.id;
  perform public.log_audit('project.submitted', 'project', pr.id::text, pr.team_id,
    jsonb_build_object('submission_code', v_code, 'version', v_version));
  perform public.notify_team(pr.team_id, 'project', 'Project submitted',
    format('"%s" was submitted (Submission ID %s, version %s).', pr.title, v_code, v_version), '/dashboard/project',
    'project_submitted', jsonb_build_object('project_title', pr.title, 'submission_code', v_code, 'version', v_version));
  return jsonb_build_object('submission_code', v_code, 'version', v_version, 'submitted_at', now());
end $$;

create or replace function public.issue_certificates(
  p_team_id uuid, p_type public.certificate_type, p_award_text text, p_user_ids uuid[] default null
) returns integer
language plpgsql security definer set search_path = public as $$
declare
  t public.teams; pr public.projects; s public.event_settings := public.settings();
  m record; v_count int := 0; v_code text; v_id uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select * into t from public.teams where id = p_team_id;
  if not found then raise exception 'Team not found.'; end if;
  -- Never issue certificates for incomplete, rejected or disqualified registrations.
  if t.status <> 'approved' then raise exception 'Certificates can only be issued to approved teams (current status: %).', t.status; end if;
  if (select count(*) from public.team_members where team_id = t.id) not between s.min_team_size and s.team_size then
    raise exception 'The team does not have a valid number of members (% to %).', s.min_team_size, s.team_size;
  end if;
  select * into pr from public.projects where team_id = t.id;
  if not found or pr.status in ('draft', 'disqualified') then
    raise exception 'The team has no eligible submitted project.';
  end if;
  if p_type = 'finalist' and pr.status not in ('shortlisted', 'finalist', 'winner') then
    raise exception 'Finalist certificates require a shortlisted, finalist or winning project.';
  end if;
  if p_type = 'winner' and pr.status <> 'winner' and not exists (select 1 from public.results where project_id = pr.id and position is not null) then
    raise exception 'Winner certificates require a winning result.';
  end if;
  if p_type = 'special_recognition' and nullif(trim(p_award_text), '') is null then
    raise exception 'Describe the special recognition.';
  end if;
  for m in
    select tm.user_id, coalesce(pp.full_name, u.full_name, u.email) as name, pv.email_status, pv.institution_status
    from public.team_members tm join public.users u on u.id = tm.user_id
    left join public.participant_profiles pp on pp.user_id = tm.user_id
    left join public.participant_verifications pv on pv.user_id = tm.user_id
    where tm.team_id = t.id and (p_user_ids is null or tm.user_id = any (p_user_ids))
  loop
    if m.email_status <> 'verified' or (s.require_institutional_verification and m.institution_status <> 'approved') then
      raise exception '% is not fully verified; certificates cannot be issued.', m.name;
    end if;
    v_code := s.certificate_id_prefix || '-' || s.edition_year || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
    insert into public.certificates (certificate_code, user_id, team_id, project_id, type, recipient_name, team_name,
      project_title, award_text, signatory_name, signatory_title, issued_by)
    values (v_code, m.user_id, t.id, pr.id, p_type, m.name, t.name, pr.title, nullif(trim(p_award_text), ''),
      s.signatory_name, s.signatory_title, auth.uid())
    on conflict do nothing returning id into v_id;
    if v_id is not null then
      v_count := v_count + 1;
      perform public.notify(m.user_id, 'certificate', 'Certificate available',
        format('Your %s certificate (%s) is ready to download.', replace(p_type::text, '_', ' '), v_code),
        '/dashboard/certificates', 'certificate_available', jsonb_build_object('certificate_code', v_code));
    end if;
  end loop;
  perform public.log_audit('certificates.issued', 'team', t.id::text, t.id, jsonb_build_object('type', p_type, 'count', v_count));
  return v_count;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb; v_require boolean := (public.settings()).require_institutional_verification;
begin
  if not public.is_staff() then raise exception 'Staff access required.'; end if;
  select jsonb_build_object(
    'total_users', (select count(*) from public.users where role = 'participant'),
    'total_teams', (select count(*) from public.teams),
    'accepted_invitations', (select count(*) from public.team_invitations where status = 'accepted'),
    'pending_invitations', (select count(*) from public.team_invitations where status = 'pending' and expires_at > now()),
    'verified_participants', (select count(*) from public.team_members tm join public.participant_verifications pv on pv.user_id = tm.user_id
                               where pv.email_status = 'verified' and (not v_require or pv.institution_status = 'approved')),
    'team_participants', (select count(*) from public.team_members),
    'pending_verifications', (select count(*) from public.participant_verifications where institution_status = 'pending'),
    'fully_verified_teams', (select count(*) from public.teams where status in ('fully_verified', 'registration_submitted', 'approved')),
    'approved_teams', (select count(*) from public.teams where status = 'approved'),
    'incomplete_teams', (select count(*) from public.teams t where (select count(*) from public.team_members m where m.team_id = t.id) < (public.settings()).min_team_size),
    'projects_submitted', (select count(*) from public.projects where status <> 'draft'),
    'projects_pending_evaluation', (select count(*) from public.projects p where p.status in ('submitted', 'under_review')
                                     and not exists (select 1 from public.evaluations e where e.project_id = p.id and e.status = 'submitted')),
    'shortlisted_teams', (select count(*) from public.projects where status in ('shortlisted', 'finalist', 'winner')),
    'assignments_total', (select count(*) from public.jury_assignments),
    'evaluations_submitted', (select count(*) from public.evaluations where status = 'submitted'),
    'teams_by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from public.teams group by status) x),
    'teams_by_category', (select coalesce(jsonb_agg(jsonb_build_object('name', coalesce(c.title, 'Unassigned'), 'value', x.n)), '[]'::jsonb)
                          from (select category_id, count(*) n from public.teams group by category_id) x
                          left join public.competition_categories c on c.id = x.category_id),
    'participants_by_department', (select coalesce(jsonb_agg(jsonb_build_object('name', d, 'value', n) order by n desc), '[]'::jsonb)
                          from (select coalesce(pp.department, 'Not specified') d, count(*) n from public.team_members tm
                                left join public.participant_profiles pp on pp.user_id = tm.user_id group by 1) x),
    'verification_breakdown', (select coalesce(jsonb_object_agg(institution_status, n), '{}'::jsonb)
                          from (select pv.institution_status, count(*) n from public.team_members tm
                                join public.participant_verifications pv on pv.user_id = tm.user_id group by 1) x),
    'submissions_by_day', (select coalesce(jsonb_agg(jsonb_build_object('date', d, 'value', n) order by d), '[]'::jsonb)
                          from (select to_char(submitted_at::date, 'YYYY-MM-DD') d, count(*) n from public.project_submissions
                                where submitted_at > now() - interval '60 days' group by 1) x),
    'registrations_by_day', (select coalesce(jsonb_agg(jsonb_build_object('date', d, 'value', n) order by d), '[]'::jsonb)
                          from (select to_char(created_at::date, 'YYYY-MM-DD') d, count(*) n from public.teams
                                where created_at > now() - interval '60 days' group by 1) x)
  ) into v;
  return v;
end $$;

create or replace function public.enqueue_deadline_reminders() returns integer
language plpgsql security definer set search_path = public as $$
declare s public.event_settings := public.settings(); v_count int := 0; r record; v_key text;
begin
  if s.registration_closes_at is not null and s.registration_closes_at between now() and now() + interval '48 hours' then
    v_key := 'registration:' || s.registration_closes_at;
    insert into public.sent_reminders (key) values (v_key) on conflict do nothing;
    if found then
      for r in select leader_id from public.teams where status not in ('registration_submitted', 'approved', 'rejected') loop
        perform public.notify(r.leader_id, 'deadline', 'Registration closes soon',
          'Complete your team (2–4 verified members) and submit the registration before the deadline.', '/dashboard/team',
          'deadline_reminder', jsonb_build_object('deadline_name', 'Team registration', 'deadline_at', s.registration_closes_at));
        v_count := v_count + 1;
      end loop;
    end if;
  end if;
  if s.verification_deadline is not null and s.verification_deadline between now() and now() + interval '48 hours' then
    v_key := 'verification:' || s.verification_deadline;
    insert into public.sent_reminders (key) values (v_key) on conflict do nothing;
    if found then
      for r in select tm.user_id from public.team_members tm join public.participant_verifications pv on pv.user_id = tm.user_id
               where pv.email_status <> 'verified' or (s.require_institutional_verification and pv.institution_status <> 'approved') loop
        perform public.notify(r.user_id, 'deadline', 'Verification deadline approaching',
          'Complete your individual verification before the deadline.', '/dashboard/verification',
          'deadline_reminder', jsonb_build_object('deadline_name', 'Individual verification', 'deadline_at', s.verification_deadline));
        v_count := v_count + 1;
      end loop;
    end if;
  end if;
  if s.project_submission_deadline is not null and s.project_submission_deadline between now() and now() + interval '48 hours' then
    v_key := 'project:' || s.project_submission_deadline;
    insert into public.sent_reminders (key) values (v_key) on conflict do nothing;
    if found then
      for r in select t.leader_id from public.teams t left join public.projects p on p.team_id = t.id
               where t.status in ('registration_submitted', 'approved') and (p.id is null or p.status = 'draft') loop
        perform public.notify(r.leader_id, 'deadline', 'Project submission deadline approaching',
          'Submit your project before the deadline.', '/dashboard/project',
          'deadline_reminder', jsonb_build_object('deadline_name', 'Project submission', 'deadline_at', s.project_submission_deadline));
        v_count := v_count + 1;
      end loop;
    end if;
  end if;
  return v_count;
end $$;

-- Re-evaluate existing teams under the new rule.
do $$
declare r record;
begin
  for r in select id from public.teams where status not in ('registration_submitted', 'approved', 'rejected', 'requires_correction') loop
    perform public.recompute_team_status(r.id);
  end loop;
end $$;
