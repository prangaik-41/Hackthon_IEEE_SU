-- =====================================================================
-- Business logic. Every mutation of competition state goes through these
-- SECURITY DEFINER functions, which run in a single transaction and check
-- the caller's identity (auth.uid()) and role server-side.
-- =====================================================================

-- ---------- Identity helpers (used by RLS) ----------
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select role from public.users where id = auth.uid() and is_active
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.users where id = auth.uid() and is_active), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('super_admin', 'competition_admin') from public.users where id = auth.uid() and is_active), false)
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('super_admin', 'competition_admin', 'verification_officer') from public.users where id = auth.uid() and is_active), false)
$$;

create or replace function public.is_jury() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.users u join public.jury_members j on j.user_id = u.id
    where u.id = auth.uid() and u.role = 'jury' and u.is_active and j.is_active
  )
$$;

create or replace function public.my_email() returns text
language sql stable security definer set search_path = public as $$
  select lower(email) from public.users where id = auth.uid()
$$;

create or replace function public.my_team_id() returns uuid
language sql stable security definer set search_path = public as $$
  select team_id from public.team_members where user_id = auth.uid()
$$;

create or replace function public.is_team_member(p_team uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = p_team and user_id = auth.uid())
$$;

create or replace function public.is_team_leader(p_team uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where team_id = p_team and user_id = auth.uid() and role = 'leader')
$$;

create or replace function public.shares_team_with(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.team_members a join public.team_members b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = p_user
  )
$$;

create or replace function public.is_assigned_jury_for_project(p_project uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_jury() and exists (
    select 1 from public.jury_assignments where project_id = p_project and jury_user_id = auth.uid()
  )
$$;

create or replace function public.is_assigned_jury_for_team(p_team uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_jury() and exists (
    select 1 from public.jury_assignments ja join public.projects p on p.id = ja.project_id
    where p.team_id = p_team and ja.jury_user_id = auth.uid()
  )
$$;

-- ---------- Internal helpers ----------
create or replace function public.settings() returns public.event_settings
language sql stable security definer set search_path = public as $$
  select * from public.event_settings where id = 1
$$;

create or replace function public.next_code(p_kind text, p_prefix text, p_year integer) returns text
language plpgsql security definer set search_path = public as $$
declare v integer;
begin
  insert into public.id_counters (kind, year, value) values (p_kind, p_year, 1)
  on conflict (kind, year) do update set value = public.id_counters.value + 1
  returning value into v;
  return p_prefix || '-' || p_year || '-' || lpad(v::text, 4, '0');
end $$;

create or replace function public.log_audit(
  p_action text, p_entity_type text, p_entity_id text, p_team_id uuid, p_details jsonb default '{}'::jsonb
) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, team_id, details)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_team_id, coalesce(p_details, '{}'::jsonb));
$$;

create or replace function public.enqueue_email(p_to text, p_template text, p_vars jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_to is null or not exists (select 1 from public.email_templates where key = p_template) then
    return;
  end if;
  insert into public.email_outbox (to_email, template_key, variables) values (lower(p_to), p_template, coalesce(p_vars, '{}'::jsonb));
end $$;

create or replace function public.notify(
  p_user uuid, p_kind text, p_title text, p_body text, p_link text,
  p_template text default null, p_vars jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = public as $$
declare v_email text; v_name text;
begin
  if p_user is null then return; end if;
  insert into public.notifications (user_id, kind, title, body, link) values (p_user, p_kind, p_title, p_body, p_link);
  if p_template is not null then
    select u.email, coalesce(pp.full_name, u.full_name, 'Participant') into v_email, v_name
    from public.users u left join public.participant_profiles pp on pp.user_id = u.id where u.id = p_user;
    perform public.enqueue_email(v_email, p_template,
      jsonb_build_object('name', v_name, 'title', p_title, 'body', p_body, 'link', p_link) || coalesce(p_vars, '{}'::jsonb));
  end if;
end $$;

create or replace function public.notify_team(
  p_team uuid, p_kind text, p_title text, p_body text, p_link text,
  p_template text default null, p_vars jsonb default '{}'::jsonb
) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select user_id from public.team_members where team_id = p_team loop
    perform public.notify(r.user_id, p_kind, p_title, p_body, p_link, p_template, p_vars);
  end loop;
end $$;

create or replace function public.notify_admins(p_kind text, p_title text, p_body text, p_link text) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.users where role in ('super_admin', 'competition_admin') and is_active loop
    perform public.notify(r.id, p_kind, p_title, p_body, p_link);
  end loop;
end $$;

create or replace function public.normalize_enrollment(p text) returns text
language sql immutable as $$
  select nullif(upper(regexp_replace(coalesce(p, ''), '\s', '', 'g')), '')
$$;

create or replace function public.clean(p jsonb, k text) returns text
language sql immutable as $$
  select nullif(trim(p ->> k), '')
$$;

create or replace function public.registration_window_open() returns boolean
language sql stable security definer set search_path = public as $$
  select s.registration_open
     and (s.registration_opens_at is null or now() >= s.registration_opens_at)
     and (s.registration_closes_at is null or now() < s.registration_closes_at)
  from public.event_settings s where s.id = 1
$$;

-- Business rule 11: membership changes are restricted after the deadline unless an admin unlocks the team.
create or replace function public.member_changes_allowed(p_team uuid) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare t public.teams; s public.event_settings; v_deadline timestamptz;
begin
  select * into t from public.teams where id = p_team;
  if not found then return false; end if;
  if t.member_changes_unlocked then return true; end if;
  if t.status in ('registration_submitted', 'approved', 'rejected') then return false; end if;
  s := public.settings();
  v_deadline := coalesce(s.member_change_deadline, s.registration_closes_at);
  return v_deadline is null or now() < v_deadline;
end $$;

-- Applies participant profile details supplied in a registration step.
create or replace function public.apply_profile(p_user uuid, p jsonb, p_require boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_name text := public.clean(p, 'full_name');
  v_mobile text := regexp_replace(coalesce(public.clean(p, 'mobile'), ''), '[^0-9+ ]', '', 'g');
  v_college text := public.clean(p, 'college');
  v_department text := public.clean(p, 'department');
  v_year text := public.clean(p, 'academic_year');
  v_enroll text := public.normalize_enrollment(p ->> 'enrollment_no');
  v_linkedin text := public.clean(p, 'linkedin_url');
  v_personal text := lower(public.clean(p, 'personal_email'));
  v_current public.participant_profiles;
  v_inst public.institution_verification_status;
begin
  if p_require and (v_name is null or v_mobile = '' or v_college is null or v_department is null
                    or v_year is null or v_enroll is null) then
    raise exception 'Full name, mobile number, college, department, academic year and enrollment / PRN number are required.';
  end if;
  if v_personal is not null and v_personal !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Personal email address is not valid.';
  end if;

  select * into v_current from public.participant_profiles where user_id = p_user;
  select institution_status into v_inst from public.participant_verifications where user_id = p_user;
  if v_inst = 'approved' and (
       (v_enroll is not null and v_enroll is distinct from v_current.enrollment_no)
    or (v_name is not null and v_name is distinct from v_current.full_name)
    or (v_college is not null and v_college is distinct from v_current.college)) then
    raise exception 'Your institutional identity is already verified. Contact the organizers to change your name, college or enrollment number.';
  end if;

  begin
    update public.participant_profiles set
      full_name = coalesce(v_name, full_name),
      mobile = coalesce(nullif(v_mobile, ''), mobile),
      college = coalesce(v_college, college),
      department = coalesce(v_department, department),
      academic_year = coalesce(v_year, academic_year),
      enrollment_no = coalesce(v_enroll, enrollment_no),
      linkedin_url = case when p ? 'linkedin_url' then v_linkedin else linkedin_url end,
      personal_email = case when p ? 'personal_email' then v_personal else personal_email end
    where user_id = p_user;
  exception
    when unique_violation then
      raise exception 'This enrollment / PRN number is already registered to another participant.';
    when check_violation then
      raise exception 'Please check the mobile number (10–15 digits) and LinkedIn URL (https://linkedin.com/...).';
  end;
  if v_name is not null then
    update public.users set full_name = v_name where id = p_user;
  end if;
end $$;

-- ---------- Team status engine ----------
create or replace function public.expire_team_invitations(p_team uuid) returns void
language sql security definer set search_path = public as $$
  update public.team_invitations set status = 'expired'
  where status = 'pending' and expires_at <= now() and (p_team is null or team_id = p_team);
$$;

create or replace function public.compute_team_status(p_team uuid) returns public.team_status
language plpgsql stable security definer set search_path = public as $$
declare v_members int; v_pending int; v_verified int; v_require boolean;
begin
  v_require := (public.settings()).require_institutional_verification;
  select count(*) into v_members from public.team_members where team_id = p_team;
  select count(*) into v_pending from public.team_invitations
    where team_id = p_team and status = 'pending' and expires_at > now();
  select count(*) into v_verified
    from public.team_members tm join public.participant_verifications pv on pv.user_id = tm.user_id
    where tm.team_id = p_team and pv.email_status = 'verified'
      and (not v_require or pv.institution_status = 'approved');
  if v_members = 4 then
    if v_verified = 4 then return 'fully_verified'; end if;
    if v_verified > 0 then return 'partially_verified'; end if;
    return 'verification_pending';
  end if;
  if v_members <= 1 and v_pending = 0 then return 'draft'; end if;
  if v_members <= 1 then return 'invitation_pending'; end if;
  return 'awaiting_member_confirmation';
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
        'All four innovators are verified. You can now submit your team registration.', '/dashboard/team',
        'team_fully_verified', '{}'::jsonb);
    end if;
  end if;
  return v_new;
end $$;

create or replace function public.team_eligibility(p_team uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_require boolean := (public.settings()).require_institutional_verification;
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
  if v_members <> 4 then
    v_issues := v_issues || format('The team has %s of 4 required members.', v_members);
  end if;
  if v_leaders <> 1 then v_issues := v_issues || 'Exactly one Team Leader is required.'::text; end if;
  if v_pending > 0 then
    v_issues := v_issues || format('%s invitation(s) are still awaiting acceptance.', v_pending);
  end if;
  if v_email < 4 then
    v_issues := v_issues || format('%s of 4 members have verified their email.', v_email);
  end if;
  if v_require and v_inst < 4 then
    v_issues := v_issues || format('%s of 4 institutional identities are approved.', v_inst);
  end if;
  return jsonb_build_object(
    'members', v_members, 'leaders', v_leaders, 'pending_invitations', v_pending,
    'emails_verified', v_email, 'institutions_approved', v_inst,
    'institutional_required', v_require,
    'eligible', coalesce(array_length(v_issues, 1), 0) = 0,
    'issues', to_jsonb(v_issues));
end $$;

-- ---------- Invitations ----------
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

create or replace function public.invitation_payload(p_invitation uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invitation_id', i.id, 'email', i.email, 'full_name', i.full_name, 'slot', i.slot,
    'expires_at', i.expires_at, 'team_id', t.id, 'team_name', t.name, 'team_code', t.team_code,
    'leader_name', coalesce(pp.full_name, u.full_name, u.email))
  from public.team_invitations i
  join public.teams t on t.id = i.team_id
  join public.users u on u.id = t.leader_id
  left join public.participant_profiles pp on pp.user_id = u.id
  where i.id = p_invitation
$$;

-- Creates a team, its leader membership and up to three invitations atomically.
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
  if jsonb_typeof(v_invites) <> 'array' or jsonb_array_length(v_invites) > 3 then
    raise exception 'A team can invite at most three members.';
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

create or replace function public.create_team(p_team jsonb, p_leader jsonb, p_invites jsonb default '[]'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in to create a team.'; end if;
  if not public.registration_window_open() then
    raise exception 'Team registration is currently closed.';
  end if;
  if (select email_verified_at from public.users where id = auth.uid()) is null then
    raise exception 'Verify your email address before creating a team.';
  end if;
  return public.create_team_core(auth.uid(), p_team, p_leader, p_invites, auth.uid());
end $$;

create or replace function public.admin_create_team(p_leader_email text, p_team jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_leader uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select id into v_leader from public.users where lower(email) = lower(trim(p_leader_email));
  if v_leader is null then
    raise exception 'No account exists for %. The leader must create an account first.', p_leader_email;
  end if;
  return public.create_team_core(v_leader, p_team, null, '[]'::jsonb, auth.uid());
end $$;

create or replace function public.update_team_info(p_team_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare t public.teams; v_name text; v_category uuid;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found then raise exception 'Team not found.'; end if;
  if not (public.is_team_leader(p_team_id) or public.is_admin()) then
    raise exception 'Only the Team Leader can edit team information.';
  end if;
  if not public.is_admin() and t.status in ('registration_submitted', 'approved', 'rejected') then
    raise exception 'Team information is locked after registration submission.';
  end if;
  v_name := coalesce(regexp_replace(trim(p ->> 'name'), '\s+', ' ', 'g'), t.name);
  if length(v_name) not between 3 and 60 then raise exception 'Team name must be between 3 and 60 characters.'; end if;
  v_category := coalesce(nullif(p ->> 'category_id', '')::uuid, t.category_id);
  if v_category is distinct from t.category_id and not exists (
      select 1 from public.competition_categories where id = v_category and is_active) then
    raise exception 'The selected competition category is not available.';
  end if;
  begin
    update public.teams set
      name = v_name, category_id = v_category,
      college = coalesce(public.clean(p, 'college'), college),
      department = coalesce(public.clean(p, 'department'), department),
      academic_year = coalesce(public.clean(p, 'academic_year'), academic_year),
      description = case when p ? 'description' then public.clean(p, 'description') else description end
    where id = p_team_id;
  exception when unique_violation then
    raise exception 'The team name "%" is already taken.', v_name;
  end;
  update public.projects set category_id = v_category where team_id = p_team_id and status = 'draft';
  perform public.log_audit('team.updated', 'team', p_team_id::text, p_team_id, p);
end $$;

create or replace function public.create_invitation(p_team_id uuid, p_slot int, p_member jsonb, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_status public.team_status; v_id uuid;
begin
  if not (public.is_team_leader(p_team_id) or public.is_admin()) then
    raise exception 'Only the Team Leader can invite members.';
  end if;
  select status into v_status from public.teams where id = p_team_id for update;
  if not public.is_admin() and not public.member_changes_allowed(p_team_id) then
    raise exception 'Team membership changes are closed. Contact the organizers.';
  end if;
  v_id := public.create_invitation_internal(p_team_id, p_slot, p_member, p_token_hash, auth.uid());
  perform public.recompute_team_status(p_team_id, true);
  return public.invitation_payload(v_id);
end $$;

create or replace function public.resend_invitation(p_invitation_id uuid, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i public.team_invitations;
begin
  select * into i from public.team_invitations where id = p_invitation_id for update;
  if not found then raise exception 'Invitation not found.'; end if;
  if not (public.is_team_leader(i.team_id) or public.is_admin()) then
    raise exception 'Only the Team Leader can resend invitations.';
  end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid invitation token.'; end if;
  if i.status not in ('pending', 'expired') then
    raise exception 'Only pending or expired invitations can be resent (current status: %).', i.status;
  end if;
  if i.sent_count >= 10 then raise exception 'This invitation has been sent too many times. Cancel it and invite again.'; end if;
  if not public.is_admin() and not public.member_changes_allowed(i.team_id) then
    raise exception 'Team membership changes are closed. Contact the organizers.';
  end if;
  if exists (select 1 from public.team_members where team_id = i.team_id and slot = i.slot) then
    raise exception 'This slot has already been filled.';
  end if;
  if exists (select 1 from public.team_invitations where team_id = i.team_id and slot = i.slot
             and status = 'pending' and id <> i.id and expires_at > now()) then
    raise exception 'Another invitation is pending for this slot.';
  end if;
  update public.team_invitations set
    token_hash = p_token_hash, status = 'pending', sent_count = sent_count + 1, last_sent_at = now(),
    expires_at = now() + make_interval(days => (public.settings()).invitation_expiry_days)
  where id = i.id;
  perform public.log_audit('invitation.resent', 'team_invitation', i.id::text, i.team_id, jsonb_build_object('email', i.email));
  perform public.recompute_team_status(i.team_id);
  return public.invitation_payload(i.id);
end $$;

create or replace function public.cancel_invitation(p_invitation_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare i public.team_invitations;
begin
  select * into i from public.team_invitations where id = p_invitation_id for update;
  if not found then raise exception 'Invitation not found.'; end if;
  if not (public.is_team_leader(i.team_id) or public.is_admin()) then
    raise exception 'Only the Team Leader can cancel invitations.';
  end if;
  if i.status <> 'pending' then raise exception 'Only pending invitations can be cancelled.'; end if;
  update public.team_invitations set status = 'cancelled', responded_at = now() where id = i.id;
  perform public.log_audit('invitation.cancelled', 'team_invitation', i.id::text, i.team_id, jsonb_build_object('email', i.email));
  perform public.recompute_team_status(i.team_id);
end $$;

-- Public lookup of an invitation by the hash of its secret token (anyone holding the link).
create or replace function public.get_invitation(p_token_hash text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i public.team_invitations; v jsonb;
begin
  select * into i from public.team_invitations where token_hash = p_token_hash;
  if not found then return null; end if;
  if i.status = 'pending' and i.expires_at <= now() then
    update public.team_invitations set status = 'expired' where id = i.id;
    i.status := 'expired';
  end if;
  select public.invitation_payload(i.id) || jsonb_build_object(
      'status', i.status, 'mobile', i.mobile, 'college', i.college, 'department', i.department,
      'academic_year', i.academic_year, 'student_id', i.student_id, 'linkedin_url', i.linkedin_url,
      'team_college', t.college, 'team_description', t.description,
      'category', (select title from public.competition_categories where id = t.category_id))
    into v
  from public.teams t where t.id = i.team_id;
  return v;
end $$;

create or replace function public.my_pending_invitations() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public.invitation_payload(i.id) order by i.created_at desc), '[]'::jsonb)
  from public.team_invitations i
  where lower(i.email) = public.my_email() and i.status = 'pending' and i.expires_at > now()
$$;

-- Business rule 4: a member joins only by personally accepting with an account whose
-- email matches the invitation and is verified.
create or replace function public.accept_invitation(p_invitation_id uuid, p_profile jsonb, p_consent boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  i public.team_invitations;
  u public.users;
  r record;
  v_team public.teams;
begin
  if v_uid is null then raise exception 'Please sign in to accept the invitation.'; end if;
  if coalesce(p_consent, false) is not true then
    raise exception 'You must review the team details and confirm your participation.';
  end if;
  select * into i from public.team_invitations where id = p_invitation_id for update;
  if not found then raise exception 'Invitation not found.'; end if;
  if i.status = 'pending' and i.expires_at <= now() then
    update public.team_invitations set status = 'expired' where id = i.id;
    perform public.recompute_team_status(i.team_id);
    return jsonb_build_object('error', 'This invitation has expired. Ask your Team Leader to resend it.');
  end if;
  if i.status <> 'pending' then
    raise exception 'This invitation is no longer active (status: %).', i.status;
  end if;
  select * into u from public.users where id = v_uid;
  if lower(u.email) <> lower(i.email) then
    raise exception 'This invitation was sent to a different email address. Sign in with the invited email to accept it.';
  end if;
  if u.email_verified_at is null then
    raise exception 'Verify your email address before accepting the invitation.';
  end if;
  if u.role <> 'participant' then
    raise exception 'Organizer and jury accounts cannot join teams.';
  end if;
  if exists (select 1 from public.team_members where user_id = v_uid) then
    raise exception 'You are already a member of a team. A participant can belong to only one team.';
  end if;
  select * into v_team from public.teams where id = i.team_id for update;
  if not public.member_changes_allowed(i.team_id) then
    raise exception 'Membership changes for this team are closed.';
  end if;
  if exists (select 1 from public.team_members where team_id = i.team_id and slot = i.slot) then
    raise exception 'This team slot has already been filled.';
  end if;

  perform public.apply_profile(v_uid, p_profile, true);
  begin
    insert into public.team_members (team_id, user_id, role, slot, invitation_id)
    values (i.team_id, v_uid, 'member', i.slot, i.id);
  exception when unique_violation then
    raise exception 'You are already a member of a team. A participant can belong to only one team.';
  end;
  update public.team_invitations set status = 'accepted', responded_at = now(), accepted_user_id = v_uid where id = i.id;

  -- Prevent acceptance of multiple invitations: other pending invitations for this email are superseded.
  for r in update public.team_invitations set status = 'superseded', responded_at = now()
           where lower(email) = lower(i.email) and status = 'pending' and id <> i.id
           returning id, team_id loop
    perform public.log_audit('invitation.superseded', 'team_invitation', r.id::text, r.team_id,
      jsonb_build_object('email', i.email, 'reason', 'joined another team'));
    perform public.notify((select leader_id from public.teams where id = r.team_id), 'invitation',
      'Invitation no longer available', format('%s joined another team. Please invite someone else.', i.email), '/dashboard/team');
    perform public.recompute_team_status(r.team_id);
  end loop;

  perform public.log_audit('invitation.accepted', 'team_invitation', i.id::text, i.team_id, jsonb_build_object('email', i.email));
  perform public.log_audit('member.added', 'team_member', v_uid::text, i.team_id, jsonb_build_object('role', 'member', 'slot', i.slot));
  perform public.notify(v_team.leader_id, 'invitation', 'Invitation accepted',
    format('%s accepted the invitation to join "%s".', coalesce(public.clean(p_profile, 'full_name'), i.full_name), v_team.name),
    '/dashboard/team', 'invitation_accepted',
    jsonb_build_object('member_name', coalesce(public.clean(p_profile, 'full_name'), i.full_name), 'team_name', v_team.name));
  perform public.notify(v_uid, 'team', 'You joined a team',
    format('You are now a member of "%s" (%s). Complete your verification next.', v_team.name, v_team.team_code),
    '/dashboard/verification');
  perform public.recompute_team_status(i.team_id, true);
  return jsonb_build_object('team_id', i.team_id, 'team_code', v_team.team_code);
end $$;

create or replace function public.decline_invitation(p_invitation_id uuid, p_token_hash text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare i public.team_invitations; v_team public.teams;
begin
  select * into i from public.team_invitations
   where (p_invitation_id is not null and id = p_invitation_id) or (p_token_hash is not null and token_hash = p_token_hash)
   limit 1 for update;
  if not found then raise exception 'Invitation not found.'; end if;
  if not ((p_token_hash is not null and i.token_hash = p_token_hash) or (auth.uid() is not null and lower(i.email) = public.my_email())) then
    raise exception 'You are not allowed to respond to this invitation.';
  end if;
  if i.status <> 'pending' then raise exception 'This invitation is no longer active (status: %).', i.status; end if;
  update public.team_invitations set status = 'declined', responded_at = now(), response_note = left(p_reason, 500) where id = i.id;
  select * into v_team from public.teams where id = i.team_id;
  perform public.log_audit('invitation.declined', 'team_invitation', i.id::text, i.team_id,
    jsonb_build_object('email', i.email, 'reason', left(p_reason, 500)));
  perform public.notify(v_team.leader_id, 'invitation', 'Invitation declined',
    format('%s declined the invitation to join "%s".', i.full_name, v_team.name), '/dashboard/team',
    'invitation_declined', jsonb_build_object('member_name', i.full_name, 'team_name', v_team.name));
  perform public.recompute_team_status(i.team_id);
end $$;

create or replace function public.remove_team_member(p_team_id uuid, p_user_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare m public.team_members; v_team public.teams;
begin
  select * into m from public.team_members where team_id = p_team_id and user_id = p_user_id;
  if not found then raise exception 'Member not found in this team.'; end if;
  if not (public.is_team_leader(p_team_id) or public.is_admin()) then
    raise exception 'Only the Team Leader can remove members.';
  end if;
  if m.role = 'leader' then raise exception 'The Team Leader cannot be removed.'; end if;
  if not public.is_admin() and not public.member_changes_allowed(p_team_id) then
    raise exception 'Member changes are closed after the deadline or after registration submission. Contact the organizers.';
  end if;
  select * into v_team from public.teams where id = p_team_id for update;
  delete from public.team_members where id = m.id;
  perform public.log_audit('member.removed', 'team_member', p_user_id::text, p_team_id,
    jsonb_build_object('slot', m.slot, 'reason', left(p_reason, 500)));
  perform public.notify(p_user_id, 'team', 'Removed from team',
    format('You were removed from team "%s".', v_team.name), '/dashboard');
  perform public.recompute_team_status(p_team_id, true);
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
    'A team member left. Invite a replacement to complete your four-member team.', '/dashboard/team');
  perform public.recompute_team_status(p_team_id, true);
end $$;

create or replace function public.admin_set_member_changes(p_team_id uuid, p_unlocked boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  update public.teams set member_changes_unlocked = p_unlocked where id = p_team_id;
  perform public.log_audit(case when p_unlocked then 'team.member_changes_unlocked' else 'team.member_changes_locked' end,
    'team', p_team_id::text, p_team_id, '{}'::jsonb);
end $$;

create or replace function public.update_my_profile(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  if exists (select 1 from public.team_members tm join public.teams t on t.id = tm.team_id
             where tm.user_id = auth.uid() and t.status in ('registration_submitted', 'approved'))
     and (p ? 'enrollment_no' and public.normalize_enrollment(p ->> 'enrollment_no') is distinct from
          (select enrollment_no from public.participant_profiles where user_id = auth.uid())) then
    raise exception 'Enrollment number cannot be changed after team registration is submitted.';
  end if;
  perform public.apply_profile(auth.uid(), p, false);
  perform public.log_audit('profile.updated', 'participant_profile', auth.uid()::text, public.my_team_id(),
    jsonb_build_object('fields', (select jsonb_agg(k) from jsonb_object_keys(p) k)));
end $$;

-- ---------- Verification ----------
create or replace function public.register_verification_document(
  p_path text, p_file_name text, p_mime text, p_size bigint, p_document_type text default 'student_id'
) returns uuid
language plpgsql security definer set search_path = public, storage as $$
declare
  s public.event_settings := public.settings();
  v_uid uuid := auth.uid();
  v_status public.institution_verification_status;
  v_size bigint := p_size;
  v_id uuid;
begin
  if v_uid is null then raise exception 'Please sign in.'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> v_uid::text then
    raise exception 'Invalid document path.';
  end if;
  if not (p_mime = any (s.allowed_id_mime_types)) then
    raise exception 'Unsupported file type. Upload a PDF, JPG or PNG file.';
  end if;
  select status into v_status from (select institution_status as status from public.participant_verifications where user_id = v_uid) x;
  if v_status = 'approved' then raise exception 'Your institutional identity is already verified.'; end if;
  if s.verification_deadline is not null and now() >= s.verification_deadline and v_status <> 'resubmission_requested' then
    raise exception 'The verification deadline has passed.';
  end if;
  select coalesce((o.metadata ->> 'size')::bigint, v_size) into v_size
    from storage.objects o where o.bucket_id = 'verification-documents' and o.name = p_path;
  if not found then raise exception 'Uploaded file not found. Please upload again.'; end if;
  if v_size > s.max_id_document_mb::bigint * 1024 * 1024 then
    raise exception 'File exceeds the % MB limit.', s.max_id_document_mb;
  end if;

  update public.verification_documents set status = 'superseded' where user_id = v_uid and status = 'pending';
  insert into public.verification_documents (user_id, document_type, storage_path, file_name, mime_type, size_bytes)
  values (v_uid, coalesce(nullif(p_document_type, ''), 'student_id'), p_path, left(p_file_name, 200), p_mime, v_size)
  returning id into v_id;
  update public.participant_verifications set
    institution_status = 'pending', institution_submitted_at = now(), institution_review_reason = null
  where user_id = v_uid;
  perform public.log_audit('verification.document_uploaded', 'verification_document', v_id::text, public.my_team_id(),
    jsonb_build_object('file_name', p_file_name, 'mime', p_mime, 'size', v_size));
  if public.my_team_id() is not null then perform public.recompute_team_status(public.my_team_id()); end if;
  return v_id;
end $$;

create or replace function public.review_verification_document(
  p_document_id uuid, p_action text, p_reason text, p_notes text
) returns void
language plpgsql security definer set search_path = public as $$
declare d public.verification_documents; v_team uuid; v_doc_status public.document_status;
        v_inst public.institution_verification_status; v_template text; v_title text;
begin
  if not public.is_staff() then raise exception 'Verification officer access required.'; end if;
  select * into d from public.verification_documents where id = p_document_id for update;
  if not found then raise exception 'Document not found.'; end if;
  if d.user_id = auth.uid() then raise exception 'You cannot review your own document.'; end if;
  if d.status <> 'pending' then raise exception 'This document has already been reviewed (status: %).', d.status; end if;
  if p_action = 'approve' then
    v_doc_status := 'approved'; v_inst := 'approved'; v_template := 'verification_approved';
    v_title := 'Institutional identity verified';
  elsif p_action = 'reject' then
    v_doc_status := 'rejected'; v_inst := 'rejected'; v_template := 'verification_rejected';
    v_title := 'Institutional verification rejected';
  elsif p_action = 'request_resubmission' then
    v_doc_status := 'resubmission_requested'; v_inst := 'resubmission_requested'; v_template := 'verification_resubmission';
    v_title := 'Please resubmit your institutional document';
  else
    raise exception 'Unknown review action.';
  end if;
  if p_action <> 'approve' and length(coalesce(trim(p_reason), '')) < 5 then
    raise exception 'A reason (at least 5 characters) is required.';
  end if;
  update public.verification_documents set status = v_doc_status, reviewed_by = auth.uid(), reviewed_at = now(),
    review_reason = nullif(trim(p_reason), ''), review_notes = nullif(trim(p_notes), '')
  where id = d.id;
  update public.participant_verifications set institution_status = v_inst, institution_reviewed_by = auth.uid(),
    institution_reviewed_at = now(), institution_review_reason = nullif(trim(p_reason), ''),
    admin_notes = coalesce(nullif(trim(p_notes), ''), admin_notes)
  where user_id = d.user_id;
  select team_id into v_team from public.team_members where user_id = d.user_id;
  perform public.log_audit('verification.' || p_action, 'verification_document', d.id::text, v_team,
    jsonb_build_object('user_id', d.user_id, 'reason', p_reason));
  perform public.notify(d.user_id, 'verification', v_title,
    coalesce('Reason: ' || nullif(trim(p_reason), ''), 'Your student identity document was approved.'),
    '/dashboard/verification', v_template, jsonb_build_object('reason', coalesce(p_reason, '')));
  if v_team is not null then perform public.recompute_team_status(v_team); end if;
end $$;

-- ---------- Team registration submission & review ----------
create or replace function public.submit_team_registration(p_team_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t public.teams; s public.event_settings := public.settings(); e jsonb;
begin
  if not public.is_team_leader(p_team_id) then raise exception 'Only the Team Leader can submit the registration.'; end if;
  select * into t from public.teams where id = p_team_id for update;
  if t.status in ('registration_submitted', 'approved') then raise exception 'Registration has already been submitted.'; end if;
  if t.status = 'rejected' then raise exception 'This registration was rejected. Contact the organizers.'; end if;
  if t.status <> 'requires_correction' and s.registration_closes_at is not null and now() >= s.registration_closes_at then
    raise exception 'The registration deadline has passed.';
  end if;
  e := public.team_eligibility(p_team_id);
  if not (e ->> 'eligible')::boolean then
    raise exception 'The team is not yet eligible: %', (select string_agg(x, ' ') from jsonb_array_elements_text(e -> 'issues') x);
  end if;
  update public.teams set status = 'registration_submitted', registration_submitted_at = now() where id = p_team_id;
  perform public.log_audit('team.registration_submitted', 'team', p_team_id::text, p_team_id, e);
  perform public.notify_team(p_team_id, 'team', 'Team registration submitted',
    format('Registration for "%s" (%s) was submitted and is awaiting organizer review.', t.name, t.team_code),
    '/dashboard/team', 'registration_submitted', jsonb_build_object('team_name', t.name, 'team_code', t.team_code));
end $$;

create or replace function public.admin_review_team(p_team_id uuid, p_action text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare t public.teams; e jsonb; v_new public.team_status; v_template text; v_title text;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select * into t from public.teams where id = p_team_id for update;
  if not found then raise exception 'Team not found.'; end if;
  if p_action = 'approve' then
    if t.status <> 'registration_submitted' then raise exception 'Only submitted registrations can be approved.'; end if;
    e := public.team_eligibility(p_team_id);
    if not (e ->> 'eligible')::boolean then
      raise exception 'Team no longer meets eligibility: %', (select string_agg(x, ' ') from jsonb_array_elements_text(e -> 'issues') x);
    end if;
    v_new := 'approved'; v_template := 'team_approved'; v_title := 'Team registration approved';
  elsif p_action = 'reject' then
    if length(coalesce(trim(p_note), '')) < 5 then raise exception 'A reason is required to reject a team.'; end if;
    v_new := 'rejected'; v_template := 'team_rejected'; v_title := 'Team registration rejected';
  elsif p_action = 'request_correction' then
    if length(coalesce(trim(p_note), '')) < 5 then raise exception 'Describe the correction required.'; end if;
    v_new := 'requires_correction'; v_template := 'correction_requested'; v_title := 'Correction requested';
  elsif p_action = 'reopen' then
    update public.teams set status = 'draft', reviewed_at = now(), reviewed_by = auth.uid(), review_note = p_note where id = p_team_id;
    perform public.recompute_team_status(p_team_id, true);
    perform public.log_audit('team.reopened', 'team', p_team_id::text, p_team_id, jsonb_build_object('note', p_note));
    return;
  else
    raise exception 'Unknown review action.';
  end if;
  update public.teams set status = v_new, reviewed_at = now(), reviewed_by = auth.uid(), review_note = nullif(trim(p_note), '')
  where id = p_team_id;
  perform public.log_audit('team.' || p_action, 'team', p_team_id::text, p_team_id, jsonb_build_object('note', p_note));
  perform public.notify_team(p_team_id, 'team', v_title, coalesce(nullif(trim(p_note), ''), v_title), '/dashboard/team',
    v_template, jsonb_build_object('team_name', t.name, 'team_code', t.team_code, 'note', coalesce(p_note, '')));
end $$;

-- ---------- Projects ----------
create or replace function public.can_edit_project_content(p_team uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_team_leader(p_team)
      or (not (public.settings()).leader_only_project_submission and public.is_team_member(p_team))
$$;

create or replace function public.assert_project_editable(p_project public.projects) returns void
language plpgsql stable security definer set search_path = public as $$
declare s public.event_settings := public.settings();
begin
  if p_project.edit_unlocked then return; end if;
  if s.project_submission_deadline is not null and now() >= s.project_submission_deadline then
    raise exception 'The project submission deadline has passed.';
  end if;
  if p_project.status = 'draft' then return; end if;
  if p_project.status = 'submitted' and s.allow_resubmission then return; end if;
  raise exception 'The project is locked (status: %). Contact the organizers to request changes.', p_project.status;
end $$;

create or replace function public.save_project(p_team_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare t public.teams; pr public.projects; v_techs text[]; v_cat uuid;
begin
  if not public.can_edit_project_content(p_team_id) then
    raise exception 'Only the Team Leader can edit the project.';
  end if;
  select * into t from public.teams where id = p_team_id;
  if t.status = 'rejected' then raise exception 'This team registration was rejected.'; end if;
  select * into pr from public.projects where team_id = p_team_id for update;
  if found then perform public.assert_project_editable(pr); end if;
  if length(coalesce(p ->> 'title', '')) > 150 then raise exception 'Project title must be at most 150 characters.'; end if;
  select coalesce(array_agg(left(trim(x), 40)) filter (where trim(x) <> ''), '{}') into v_techs
    from jsonb_array_elements_text(coalesce(p -> 'technologies', '[]'::jsonb)) x;
  if array_length(v_techs, 1) > 25 then raise exception 'List at most 25 technologies.'; end if;
  v_cat := coalesce(nullif(p ->> 'category_id', '')::uuid, t.category_id);
  if v_cat is not null and not exists (select 1 from public.competition_categories where id = v_cat and is_active) then
    raise exception 'The selected category is not available.';
  end if;
  begin
    if pr.id is null then
      insert into public.projects (team_id, created_by, updated_by, category_id) values (p_team_id, auth.uid(), auth.uid(), v_cat)
      returning * into pr;
    end if;
    update public.projects set
      title = coalesce(public.clean(p, 'title'), ''),
      category_id = v_cat,
      problem_statement = public.clean(p, 'problem_statement'),
      proposed_solution = public.clean(p, 'proposed_solution'),
      abstract = public.clean(p, 'abstract'),
      objectives = public.clean(p, 'objectives'),
      innovation = public.clean(p, 'innovation'),
      methodology = public.clean(p, 'methodology'),
      technologies = v_techs,
      hardware_components = public.clean(p, 'hardware_components'),
      software_components = public.clean(p, 'software_components'),
      expected_outcomes = public.clean(p, 'expected_outcomes'),
      applications = public.clean(p, 'applications'),
      future_scope = public.clean(p, 'future_scope'),
      development_stage = public.clean(p, 'development_stage'),
      video_url = public.clean(p, 'video_url'),
      github_url = public.clean(p, 'github_url'),
      updated_by = auth.uid()
    where id = pr.id;
  exception when check_violation then
    raise exception 'Check the development stage and links (video and GitHub links must start with https://).';
  end;
  perform public.log_audit('project.saved', 'project', pr.id::text, p_team_id, jsonb_build_object('title', p ->> 'title'));
  return pr.id;
end $$;

create or replace function public.register_project_file(
  p_project_id uuid, p_kind text, p_path text, p_file_name text, p_mime text, p_size bigint
) returns jsonb
language plpgsql security definer set search_path = public, storage as $$
declare pr public.projects; s public.event_settings := public.settings(); v_size bigint := p_size;
        v_replaced jsonb := '[]'::jsonb; v_id uuid;
begin
  select * into pr from public.projects where id = p_project_id for update;
  if not found then raise exception 'Save the project draft before uploading files.'; end if;
  if not public.can_edit_project_content(pr.team_id) then raise exception 'Only the Team Leader can upload project files.'; end if;
  perform public.assert_project_editable(pr);
  if p_kind not in ('abstract', 'report', 'presentation', 'image', 'additional') then raise exception 'Unknown file type.'; end if;
  if split_part(p_path, '/', 1) <> pr.team_id::text then raise exception 'Invalid file path.'; end if;
  if not (p_mime = any (s.allowed_project_mime_types)) then raise exception 'This file format is not accepted.'; end if;
  if p_kind = 'abstract' and p_mime <> 'application/pdf' then raise exception 'The project abstract must be a PDF.'; end if;
  if p_kind = 'image' and p_mime not like 'image/%' then raise exception 'Project images must be JPG, PNG or WebP.'; end if;
  if p_kind = 'presentation' and p_mime not in ('application/pdf', 'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation') then
    raise exception 'The presentation must be a PDF or PowerPoint file.';
  end if;
  select coalesce((o.metadata ->> 'size')::bigint, v_size) into v_size
    from storage.objects o where o.bucket_id = 'project-files' and o.name = p_path;
  if not found then raise exception 'Uploaded file not found. Please upload again.'; end if;
  if v_size > s.max_project_file_mb::bigint * 1024 * 1024 then raise exception 'File exceeds the % MB limit.', s.max_project_file_mb; end if;
  if p_kind = 'image' and (select count(*) from public.project_files where project_id = pr.id and kind = 'image') >= 8 then
    raise exception 'At most 8 project images can be uploaded.';
  end if;
  if p_kind = 'additional' and (select count(*) from public.project_files where project_id = pr.id and kind = 'additional') >= 5 then
    raise exception 'At most 5 additional documents can be uploaded.';
  end if;
  if p_kind in ('abstract', 'report', 'presentation') then
    with d as (delete from public.project_files where project_id = pr.id and kind = p_kind returning storage_path)
    select coalesce(jsonb_agg(storage_path), '[]'::jsonb) into v_replaced from d;
  end if;
  insert into public.project_files (project_id, kind, storage_path, file_name, mime_type, size_bytes, uploaded_by)
  values (pr.id, p_kind, p_path, left(p_file_name, 200), p_mime, v_size, auth.uid()) returning id into v_id;
  perform public.log_audit('project.file_uploaded', 'project_file', v_id::text, pr.team_id,
    jsonb_build_object('kind', p_kind, 'file_name', p_file_name));
  return jsonb_build_object('file_id', v_id, 'replaced_paths', v_replaced);
end $$;

create or replace function public.delete_project_file(p_file_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare f public.project_files; pr public.projects;
begin
  select * into f from public.project_files where id = p_file_id;
  if not found then raise exception 'File not found.'; end if;
  select * into pr from public.projects where id = f.project_id for update;
  if not public.can_edit_project_content(pr.team_id) then raise exception 'Only the Team Leader can remove files.'; end if;
  perform public.assert_project_editable(pr);
  delete from public.project_files where id = f.id;
  perform public.log_audit('project.file_deleted', 'project_file', f.id::text, pr.team_id, jsonb_build_object('file_name', f.file_name));
  return f.storage_path;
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
    raise exception 'Submit your verified four-member team registration before submitting the project.';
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

create or replace function public.admin_update_project(p_project_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare pr public.projects; v_status public.project_status; t public.teams;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select * into pr from public.projects where id = p_project_id for update;
  if not found then raise exception 'Project not found.'; end if;
  select * into t from public.teams where id = pr.team_id;
  v_status := coalesce(nullif(p ->> 'status', '')::public.project_status, pr.status);
  if v_status <> pr.status and pr.status = 'draft' then
    raise exception 'Draft projects cannot be moved into evaluation states.';
  end if;
  if coalesce((p ->> 'is_public')::boolean, pr.is_public) and v_status in ('draft', 'disqualified') then
    raise exception 'Only submitted, non-disqualified projects can be shown publicly.';
  end if;
  update public.projects set
    status = v_status,
    status_note = case when p ? 'status_note' then public.clean(p, 'status_note') else status_note end,
    is_public = coalesce((p ->> 'is_public')::boolean, is_public),
    public_summary = case when p ? 'public_summary' then public.clean(p, 'public_summary') else public_summary end,
    edit_unlocked = coalesce((p ->> 'edit_unlocked')::boolean, edit_unlocked)
  where id = pr.id;
  update public.teams set is_shortlisted = v_status in ('shortlisted', 'finalist', 'winner') where id = pr.team_id;
  perform public.log_audit('project.admin_updated', 'project', pr.id::text, pr.team_id, p);
  if v_status <> pr.status then
    if v_status in ('shortlisted', 'finalist') then
      perform public.notify_team(pr.team_id, 'results', 'Congratulations — your team is shortlisted',
        format('"%s" has been moved to %s.', pr.title, replace(v_status::text, '_', ' ')), '/dashboard/results',
        'shortlisted', jsonb_build_object('project_title', pr.title, 'team_name', t.name, 'stage', replace(v_status::text, '_', ' ')));
    elsif v_status in ('not_shortlisted', 'disqualified', 'winner', 'under_review') then
      perform public.notify_team(pr.team_id, 'results', 'Project status updated',
        format('The status of "%s" is now: %s.', pr.title, replace(v_status::text, '_', ' ')), '/dashboard/results');
    end if;
  end if;
end $$;

-- ---------- Jury & evaluation ----------
create or replace function public.admin_assign_jury(p_jury_user uuid, p_project_id uuid, p_round_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; pr public.projects;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  if not exists (select 1 from public.jury_members j join public.users u on u.id = j.user_id
                 where j.user_id = p_jury_user and j.is_active and u.role = 'jury') then
    raise exception 'Selected user is not an active jury member.';
  end if;
  select * into pr from public.projects where id = p_project_id;
  if not found or pr.status in ('draft', 'disqualified') then
    raise exception 'Only submitted projects can be assigned for evaluation.';
  end if;
  insert into public.jury_assignments (jury_user_id, project_id, round_id, assigned_by)
  values (p_jury_user, p_project_id, p_round_id, auth.uid())
  on conflict (jury_user_id, project_id, round_id) do nothing returning id into v_id;
  if v_id is null then raise exception 'This project is already assigned to that jury member for this round.'; end if;
  if pr.status = 'submitted' then update public.projects set status = 'under_review' where id = pr.id; end if;
  perform public.log_audit('jury.assigned', 'jury_assignment', v_id::text, pr.team_id,
    jsonb_build_object('jury_user_id', p_jury_user, 'round_id', p_round_id));
  perform public.notify(p_jury_user, 'jury', 'New project assigned',
    format('"%s" has been assigned to you for evaluation.', pr.title), '/jury', 'jury_assignment',
    jsonb_build_object('project_title', pr.title));
  return v_id;
end $$;

create or replace function public.admin_unassign_jury(p_assignment_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a public.jury_assignments;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select * into a from public.jury_assignments where id = p_assignment_id;
  if not found then raise exception 'Assignment not found.'; end if;
  if exists (select 1 from public.evaluations where assignment_id = a.id and status = 'submitted') then
    raise exception 'This assignment already has a submitted evaluation. Reopen or keep it.';
  end if;
  delete from public.jury_assignments where id = a.id;
  perform public.log_audit('jury.unassigned', 'jury_assignment', a.id::text,
    (select team_id from public.projects where id = a.project_id), jsonb_build_object('jury_user_id', a.jury_user_id));
end $$;

create or replace function public.applicable_criteria(p_round uuid) returns setof public.evaluation_criteria
language sql stable security definer set search_path = public as $$
  select * from public.evaluation_criteria
  where is_active and (round_id is null or round_id = p_round)
  order by sort_order, name
$$;

create or replace function public.save_evaluation(
  p_assignment_id uuid, p_scores jsonb, p_comments text, p_coi_declared boolean,
  p_has_conflict boolean, p_conflict_details text, p_submit boolean
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a public.jury_assignments; ev public.evaluations; sc jsonb; c public.evaluation_criteria;
        v_missing int; v_weighted numeric; v_score numeric;
begin
  select * into a from public.jury_assignments where id = p_assignment_id;
  if not found or a.jury_user_id <> auth.uid() or not public.is_jury() then
    raise exception 'This project is not assigned to you.';
  end if;
  select * into ev from public.evaluations where assignment_id = a.id for update;
  if found and ev.status = 'submitted' then
    raise exception 'This evaluation has already been submitted. Contact the administrator to reopen it.';
  end if;
  if not found then
    insert into public.evaluations (assignment_id, jury_user_id, project_id, round_id)
    values (a.id, a.jury_user_id, a.project_id, a.round_id) returning * into ev;
  end if;
  update public.evaluations set
    overall_comments = nullif(trim(p_comments), ''),
    coi_declared_at = case when p_coi_declared then coalesce(coi_declared_at, now()) else null end,
    has_conflict = coalesce(p_has_conflict, false),
    conflict_details = nullif(trim(p_conflict_details), '')
  where id = ev.id;
  for sc in select * from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) loop
    select * into c from public.applicable_criteria(a.round_id) where id = (sc ->> 'criterion_id')::uuid;
    if not found then raise exception 'Unknown evaluation criterion.'; end if;
    if nullif(sc ->> 'score', '') is null then
      delete from public.evaluation_scores where evaluation_id = ev.id and criterion_id = c.id;
      continue;
    end if;
    v_score := (sc ->> 'score')::numeric;
    if v_score < 0 or v_score > c.max_score then
      raise exception 'Score for "%" must be between 0 and %.', c.name, c.max_score;
    end if;
    insert into public.evaluation_scores (evaluation_id, criterion_id, score, comment)
    values (ev.id, c.id, v_score, nullif(trim(sc ->> 'comment'), ''))
    on conflict (evaluation_id, criterion_id) do update set score = excluded.score, comment = excluded.comment;
  end loop;

  if coalesce(p_has_conflict, false) and not coalesce(ev.has_conflict, false) then
    perform public.notify_admins('jury', 'Conflict of interest declared',
      'A jury member declared a conflict of interest for an assigned project. Please reassign it.', '/admin/jury');
    perform public.log_audit('evaluation.conflict_declared', 'evaluation', ev.id::text,
      (select team_id from public.projects where id = a.project_id), jsonb_build_object('details', p_conflict_details));
  end if;

  if p_submit then
    if not coalesce(p_coi_declared, false) then
      raise exception 'Complete the conflict-of-interest declaration before submitting.';
    end if;
    if coalesce(p_has_conflict, false) then
      raise exception 'You declared a conflict of interest, so this evaluation cannot be submitted. The administrators have been notified.';
    end if;
    select count(*) into v_missing from public.applicable_criteria(a.round_id) c2
      where not exists (select 1 from public.evaluation_scores s where s.evaluation_id = ev.id and s.criterion_id = c2.id);
    if v_missing > 0 then raise exception 'Score all criteria before submitting (% remaining).', v_missing; end if;
    select round(sum(s.score / c2.max_score * c2.weight) / nullif(sum(c2.weight), 0) * 100, 3) into v_weighted
      from public.applicable_criteria(a.round_id) c2 join public.evaluation_scores s on s.criterion_id = c2.id and s.evaluation_id = ev.id;
    update public.evaluations set status = 'submitted', weighted_score = v_weighted, submitted_at = now() where id = ev.id;
    perform public.log_audit('evaluation.submitted', 'evaluation', ev.id::text,
      (select team_id from public.projects where id = a.project_id), jsonb_build_object('weighted_score', v_weighted));
    return jsonb_build_object('evaluation_id', ev.id, 'status', 'submitted', 'weighted_score', v_weighted);
  end if;
  return jsonb_build_object('evaluation_id', ev.id, 'status', 'draft');
end $$;

create or replace function public.admin_reopen_evaluation(p_evaluation_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  update public.evaluations set status = 'draft', submitted_at = null, weighted_score = null where id = p_evaluation_id;
  perform public.log_audit('evaluation.reopened', 'evaluation', p_evaluation_id::text, null, '{}'::jsonb);
end $$;

-- Ranking with configurable tie-breaking (up to three criteria, then earliest first submission).
create or replace function public.project_rankings(p_round_id uuid default null)
returns table (
  project_id uuid, team_id uuid, team_code text, team_name text, project_title text, submission_code text,
  category_id uuid, category_title text, project_status public.project_status,
  average_score numeric, evaluations_count bigint, assigned_count bigint,
  tie_break_1 numeric, tie_break_2 numeric, tie_break_3 numeric,
  overall_rank bigint, category_rank bigint
)
language plpgsql stable security definer set search_path = public as $$
declare tb uuid[] := (public.settings()).tie_break_criteria;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  return query
  with ev as (
    select e.project_id, avg(e.weighted_score) as avg_score, count(*) as n
    from public.evaluations e
    where e.status = 'submitted' and not e.has_conflict and (p_round_id is null or e.round_id = p_round_id)
    group by e.project_id
  ), asg as (
    select ja.project_id, count(*) as n from public.jury_assignments ja
    where p_round_id is null or ja.round_id = p_round_id group by ja.project_id
  ), crit as (
    select e.project_id, s.criterion_id, avg(s.score / c.max_score) as norm
    from public.evaluation_scores s
    join public.evaluations e on e.id = s.evaluation_id and e.status = 'submitted' and not e.has_conflict
    join public.evaluation_criteria c on c.id = s.criterion_id
    where p_round_id is null or e.round_id = p_round_id
    group by e.project_id, s.criterion_id
  ), base as (
    select p.id as pid, t.id as tid, t.team_code, t.name, p.title, p.submission_code, p.category_id as cid,
           cat.title as ctitle, p.status, round(ev.avg_score, 3) as avg_score, coalesce(ev.n, 0) as n,
           coalesce(asg.n, 0) as an,
           (select round(norm * 100, 3) from crit where crit.project_id = p.id and crit.criterion_id = tb[1]) as t1,
           (select round(norm * 100, 3) from crit where crit.project_id = p.id and crit.criterion_id = tb[2]) as t2,
           (select round(norm * 100, 3) from crit where crit.project_id = p.id and crit.criterion_id = tb[3]) as t3,
           p.first_submitted_at
    from public.projects p
    join public.teams t on t.id = p.team_id
    left join public.competition_categories cat on cat.id = p.category_id
    left join ev on ev.project_id = p.id
    left join asg on asg.project_id = p.id
    where p.status <> 'draft'
  )
  select b.pid, b.tid, b.team_code, b.name, b.title, b.submission_code, b.cid, b.ctitle, b.status,
         b.avg_score, b.n, b.an, b.t1, b.t2, b.t3,
         case when b.avg_score is null then null else rank() over (
           order by b.avg_score desc nulls last, b.t1 desc nulls last, b.t2 desc nulls last, b.t3 desc nulls last, b.first_submitted_at asc) end,
         case when b.avg_score is null then null else rank() over (partition by b.cid
           order by b.avg_score desc nulls last, b.t1 desc nulls last, b.t2 desc nulls last, b.t3 desc nulls last, b.first_submitted_at asc) end
  from base b
  order by b.avg_score desc nulls last, b.t1 desc nulls last, b.t2 desc nulls last, b.t3 desc nulls last, b.first_submitted_at asc;
end $$;

-- ---------- Results ----------
create or replace function public.admin_upsert_result(p_project_id uuid, p_position int, p_award text, p_round_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pr public.projects;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  select * into pr from public.projects where id = p_project_id;
  if not found or pr.status in ('draft', 'disqualified') then raise exception 'Only evaluated, eligible projects can receive results.'; end if;
  if p_position is null and nullif(trim(p_award), '') is null then raise exception 'Provide a position or an award.'; end if;
  insert into public.results (project_id, team_id, category_id, round_id, position, award, created_by)
  values (pr.id, pr.team_id, pr.category_id, p_round_id, p_position, nullif(trim(p_award), ''), auth.uid())
  on conflict (project_id) do update set position = excluded.position, award = excluded.award, round_id = excluded.round_id;
  perform public.log_audit('result.saved', 'result', pr.id::text, pr.team_id, jsonb_build_object('position', p_position, 'award', p_award));
end $$;

create or replace function public.admin_delete_result(p_project_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  delete from public.results where project_id = p_project_id;
  perform public.log_audit('result.deleted', 'result', p_project_id::text, null, '{}'::jsonb);
end $$;

create or replace function public.admin_publish_results(p_publish boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  update public.event_settings set results_published = p_publish, updated_by = auth.uid() where id = 1;
  if p_publish then
    for r in update public.results set is_published = true, published_at = coalesce(published_at, now())
             where not is_published returning team_id loop
      perform public.notify_team(r.team_id, 'results', 'Results announced',
        'The official results have been published.', '/results', 'results_published', '{}'::jsonb);
    end loop;
  end if;
  perform public.log_audit(case when p_publish then 'results.published' else 'results.hidden' end, 'event_settings', '1', null, '{}'::jsonb);
end $$;

create or replace function public.public_results() returns table (
  "position" int, award text, team_name text, team_code text, project_title text, category_title text
)
language sql stable security definer set search_path = public as $$
  select r.position, r.award, t.name, t.team_code, p.title, c.title
  from public.results r
  join public.teams t on t.id = r.team_id
  join public.projects p on p.id = r.project_id
  left join public.competition_categories c on c.id = r.category_id
  where (public.settings()).results_published and r.is_published
  order by c.title nulls last, r.position nulls last, t.name
$$;

-- ---------- Certificates ----------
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
  if (select count(*) from public.team_members where team_id = t.id) <> 4 then raise exception 'The team does not have four members.'; end if;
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

create or replace function public.revoke_certificate(p_certificate_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  if length(coalesce(trim(p_reason), '')) < 5 then raise exception 'A reason is required.'; end if;
  update public.certificates set revoked_at = now(), revoke_reason = p_reason where id = p_certificate_id and revoked_at is null;
  perform public.log_audit('certificate.revoked', 'certificate', p_certificate_id::text, null, jsonb_build_object('reason', p_reason));
end $$;

create or replace function public.verify_certificate(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((
    select jsonb_build_object(
      'found', true, 'valid', c.revoked_at is null, 'certificate_code', c.certificate_code,
      'recipient_name', c.recipient_name, 'team_name', c.team_name, 'project_title', c.project_title,
      'type', c.type, 'award_text', c.award_text, 'issue_date', c.issue_date,
      'event_title', (public.settings()).event_title, 'organizer', (public.settings()).organizer,
      'revoked_at', c.revoked_at)
    from public.certificates c where c.certificate_code = upper(trim(p_code))
  ), jsonb_build_object('found', false))
$$;

-- ---------- Public read models ----------
create or replace function public.public_team_info(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'team_code', t.team_code, 'name', t.name, 'college', t.college, 'department', t.department,
    'category', c.title, 'status', t.status, 'approved_at', t.reviewed_at,
    'member_count', (select count(*) from public.team_members where team_id = t.id),
    'project_title', (select title from public.projects where team_id = t.id and is_public),
    'event_title', (public.settings()).event_title)
  from public.teams t left join public.competition_categories c on c.id = t.category_id
  where t.team_code = upper(trim(p_code)) and t.status = 'approved'
$$;

create or replace function public.public_projects(p_search text default null, p_category uuid default null)
returns table (id uuid, title text, team_name text, category_id uuid, category_title text, summary text,
               technologies text[], development_stage text, cover_path text)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, t.name, p.category_id, c.title, coalesce(p.public_summary, left(p.abstract, 280)),
         p.technologies, p.development_stage,
         (select storage_path from public.project_files f where f.project_id = p.id and f.kind = 'image' order by created_at limit 1)
  from public.projects p join public.teams t on t.id = p.team_id
  left join public.competition_categories c on c.id = p.category_id
  where p.is_public and p.status not in ('draft', 'disqualified')
    and (p_category is null or p.category_id = p_category)
    and (nullif(trim(p_search), '') is null
         or p.title ilike '%' || trim(p_search) || '%'
         or t.name ilike '%' || trim(p_search) || '%'
         or c.title ilike '%' || trim(p_search) || '%'
         or exists (select 1 from unnest(p.technologies) x where x ilike '%' || trim(p_search) || '%'))
  order by p.title
$$;

create or replace function public.public_project(p_id uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'title', p.title, 'team_name', t.name, 'team_code', t.team_code, 'college', t.college,
    'category', c.title, 'summary', p.public_summary, 'abstract', p.abstract,
    'problem_statement', p.problem_statement, 'proposed_solution', p.proposed_solution,
    'technologies', p.technologies, 'applications', p.applications, 'future_scope', p.future_scope,
    'development_stage', p.development_stage, 'video_url', p.video_url, 'github_url', p.github_url,
    'images', (select coalesce(jsonb_agg(storage_path order by created_at), '[]'::jsonb)
               from public.project_files f where f.project_id = p.id and f.kind = 'image'))
  from public.projects p join public.teams t on t.id = p.team_id
  left join public.competition_categories c on c.id = p.category_id
  where p.id = p_id and p.is_public and p.status not in ('draft', 'disqualified')
$$;

-- ---------- Statistics ----------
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
    'incomplete_teams', (select count(*) from public.teams t where (select count(*) from public.team_members m where m.team_id = t.id) < 4),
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

-- ---------- Role management ----------
create or replace function public.admin_set_user_role(p_user_id uuid, p_role public.app_role, p_jury jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_old public.app_role;
begin
  if not public.is_admin() then raise exception 'Administrator access required.'; end if;
  if p_user_id = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  select role into v_old from public.users where id = p_user_id;
  if not found then raise exception 'User not found.'; end if;
  if not public.is_super_admin() and (p_role in ('super_admin', 'competition_admin') or v_old in ('super_admin', 'competition_admin')) then
    raise exception 'Only a Super Administrator can grant or revoke administrator roles.';
  end if;
  if p_role <> 'participant' and exists (select 1 from public.team_members where user_id = p_user_id) then
    raise exception 'This user is a registered participant in a team and cannot be given an organizer or jury role.';
  end if;
  update public.users set role = p_role where id = p_user_id;
  if p_role = 'jury' then
    insert into public.jury_members (user_id, display_name, designation, organization, expertise, is_active)
    values (p_user_id,
            coalesce(public.clean(p_jury, 'display_name'), (select coalesce(full_name, email) from public.users where id = p_user_id)),
            public.clean(p_jury, 'designation'), public.clean(p_jury, 'organization'), public.clean(p_jury, 'expertise'), true)
    on conflict (user_id) do update set is_active = true,
      display_name = coalesce(public.clean(p_jury, 'display_name'), public.jury_members.display_name),
      designation = coalesce(public.clean(p_jury, 'designation'), public.jury_members.designation),
      organization = coalesce(public.clean(p_jury, 'organization'), public.jury_members.organization),
      expertise = coalesce(public.clean(p_jury, 'expertise'), public.jury_members.expertise);
  else
    update public.jury_members set is_active = false where user_id = p_user_id;
  end if;
  perform public.log_audit('user.role_changed', 'user', p_user_id::text, null, jsonb_build_object('from', v_old, 'to', p_role));
end $$;

create or replace function public.admin_set_user_active(p_user_id uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_super_admin() then raise exception 'Super Administrator access required.'; end if;
  if p_user_id = auth.uid() then raise exception 'You cannot deactivate yourself.'; end if;
  update public.users set is_active = p_active where id = p_user_id;
  perform public.log_audit(case when p_active then 'user.activated' else 'user.deactivated' end, 'user', p_user_id::text, null, '{}'::jsonb);
end $$;

-- ---------- Rate limiting ----------
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_window timestamptz; v_count int;
begin
  if p_window_seconds < 1 or p_max < 1 or length(p_key) > 200 then return false; end if;
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits (key, window_start, count) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = public.rate_limits.count + 1
  returning count into v_count;
  if random() < 0.02 then delete from public.rate_limits where window_start < now() - interval '1 day'; end if;
  return v_count <= p_max;
end $$;

-- ---------- Scheduled jobs (service role only) ----------
create or replace function public.claim_email_batch(p_limit integer default 25) returns setof public.email_outbox
language sql security definer set search_path = public as $$
  update public.email_outbox o set status = 'sending', attempts = attempts + 1
  where o.id in (
    select id from public.email_outbox
    where status = 'pending' or (status = 'failed' and attempts < 5)
       or (status = 'sending' and created_at < now() - interval '15 minutes' and attempts < 5)
    order by created_at limit p_limit for update skip locked)
  returning o.*;
$$;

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
          'Complete your four-member team and submit the registration before the deadline.', '/dashboard/team',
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

create or replace function public.dispatch_announcement_emails() returns integer
language plpgsql security definer set search_path = public as $$
declare a public.announcements; r record; v_count int := 0;
begin
  for a in select * from public.announcements
           where is_published and send_email and emailed_at is null and publish_at <= now() for update skip locked loop
    for r in
      select distinct u.id from public.users u
      left join public.team_members tm on tm.user_id = u.id
      where u.is_active and (
        (a.audience in ('public', 'participants') and tm.user_id is not null)
        or (a.audience = 'leaders' and tm.role = 'leader')
        or (a.audience = 'jury' and u.role = 'jury')
        or (a.audience = 'staff' and u.role in ('super_admin', 'competition_admin', 'verification_officer')))
    loop
      perform public.notify(r.id, 'announcement', a.title, left(a.body, 400), '/dashboard/announcements',
        'announcement', jsonb_build_object('announcement_title', a.title, 'announcement_body', a.body));
      v_count := v_count + 1;
    end loop;
    update public.announcements set emailed_at = now() where id = a.id;
  end loop;
  return v_count;
end $$;

-- ---------- Auth synchronisation ----------
create or replace function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, full_name, email_verified_at)
  values (new.id, lower(new.email), nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), new.email_confirmed_at)
  on conflict (id) do nothing;
  insert into public.participant_profiles (user_id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')) on conflict do nothing;
  insert into public.participant_verifications (user_id, email_status, email_verified_at)
  values (new.id, case when new.email_confirmed_at is null then 'pending' else 'verified' end::public.email_verification_status,
          new.email_confirmed_at)
  on conflict do nothing;
  return new;
end $$;

create or replace function public.handle_auth_user_updated() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_team uuid;
begin
  if new.email is distinct from old.email then
    update public.users set email = lower(new.email) where id = new.id;
  end if;
  if new.email_confirmed_at is not null and old.email_confirmed_at is null then
    update public.users set email_verified_at = new.email_confirmed_at where id = new.id;
    update public.participant_verifications set email_status = 'verified', email_verified_at = new.email_confirmed_at
    where user_id = new.id;
    perform public.notify(new.id, 'account', 'Email verified',
      'Your account is active. You can now create or join a team.', '/dashboard', 'account_verified', '{}'::jsonb);
    select team_id into v_team from public.team_members where user_id = new.id;
    if v_team is not null then perform public.recompute_team_status(v_team); end if;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();
create trigger on_auth_user_updated after update on auth.users
  for each row execute function public.handle_auth_user_updated();

-- Guard privileged columns against direct client updates.
create or replace function public.guard_user_columns() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') and (
       new.role is distinct from old.role or new.is_active is distinct from old.is_active
    or new.email is distinct from old.email or new.email_verified_at is distinct from old.email_verified_at) then
    raise exception 'You are not allowed to change these account fields.';
  end if;
  return new;
end $$;
create trigger users_guard before update on public.users for each row execute function public.guard_user_columns();
