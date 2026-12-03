-- 0013 · Team registration fee (one payment per team, paid by UPI and verified manually)
--   IEEE student member Team Leader ....... ₹349
--   Non-IEEE member Team Leader ........... ₹399
-- The Team Leader pays by UPI, enters the UTR / transaction ID and uploads a screenshot.
-- A verification officer or administrator verifies or rejects the payment. Team registration
-- can only be submitted after the payment is verified (when payment_required is on).

-- ---------- Settings ----------
alter table public.event_settings
  add column if not exists payment_required boolean not null default true,
  add column if not exists fee_ieee_member integer not null default 349 check (fee_ieee_member between 0 and 100000),
  add column if not exists fee_non_member integer not null default 399 check (fee_non_member between 0 and 100000),
  add column if not exists upi_id text default 'pranav.ctrl@oksbi' check (upi_id is null or upi_id ~ '^[A-Za-z0-9._-]{2,255}@[A-Za-z][A-Za-z0-9.-]{1,63}$'),
  add column if not exists upi_payee_name text default 'IEEE INNOVATE 2K26',
  add column if not exists payment_instructions text;

update public.event_settings set
  payment_required = true,
  fee_ieee_member = 349,
  fee_non_member = 399,
  upi_id = coalesce(upi_id, 'pranav.ctrl@oksbi'),
  upi_payee_name = coalesce(upi_payee_name, 'IEEE INNOVATE 2K26')
where id = 1;

-- ---------- Payments ----------
create table if not exists public.team_payments (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null unique references public.teams (id) on delete cascade,
  category text not null check (category in ('ieee_member', 'non_member')),
  ieee_membership_no text check (ieee_membership_no is null or ieee_membership_no ~ '^[0-9]{6,12}$'),
  amount integer not null check (amount >= 0),
  utr text not null check (utr ~ '^[A-Z0-9]{8,35}$'),
  payer_name text not null,
  proof_path text not null,
  proof_file_name text,
  proof_mime text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  submitted_by uuid references public.users (id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references public.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (category <> 'ieee_member' or ieee_membership_no is not null)
);
create unique index if not exists team_payments_utr_active on public.team_payments (utr) where status <> 'rejected';
create index if not exists team_payments_status on public.team_payments (status, submitted_at);
create trigger team_payments_touch before update on public.team_payments for each row execute function public.touch_updated_at();

alter table public.team_payments enable row level security;
create policy team_payments_read on public.team_payments for select
  using (public.is_team_member(team_id) or public.is_staff());
grant select on public.team_payments to authenticated;

-- ---------- Storage: private payment screenshots ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('payment-proofs', 'payment-proofs', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.can_upload_payment_folder(p_folder text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_team uuid;
begin
  begin
    v_team := p_folder::uuid;
  exception when others then
    return false;
  end;
  return public.is_team_leader(v_team);
end $$;

create or replace function public.can_read_payment_folder(p_folder text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_team uuid;
begin
  begin
    v_team := p_folder::uuid;
  exception when others then
    return false;
  end;
  return public.is_team_member(v_team) or public.is_staff();
end $$;

revoke execute on function public.can_upload_payment_folder(text), public.can_read_payment_folder(text) from public;
grant execute on function public.can_upload_payment_folder(text), public.can_read_payment_folder(text) to authenticated;

create policy "payment proofs: leader upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-proofs' and public.can_upload_payment_folder((storage.foldername(name))[1]));
create policy "payment proofs: team or staff read" on storage.objects for select to authenticated
  using (bucket_id = 'payment-proofs' and public.can_read_payment_folder((storage.foldername(name))[1]));

-- ---------- Submit (Team Leader) ----------
create or replace function public.submit_team_payment(
  p_team_id uuid, p_category text, p_membership_no text, p_utr text, p_payer_name text,
  p_proof_path text, p_proof_file_name text default null, p_proof_mime text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s public.event_settings := public.settings();
  t public.teams;
  existing public.team_payments;
  v_no text := nullif(regexp_replace(coalesce(p_membership_no, ''), '\s', '', 'g'), '');
  v_utr text := upper(regexp_replace(coalesce(p_utr, ''), '\s', '', 'g'));
  v_payer text := nullif(regexp_replace(trim(coalesce(p_payer_name, '')), '\s+', ' ', 'g'), '');
  v_amount integer;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in to submit the payment.'; end if;
  if not public.is_team_leader(p_team_id) then
    raise exception 'Only the Team Leader can submit the registration fee payment.';
  end if;
  if not s.payment_required then raise exception 'No registration fee is required at the moment.'; end if;
  select * into t from public.teams where id = p_team_id;
  if t.status = 'rejected' then raise exception 'This registration was rejected. Contact the organizers.'; end if;
  if p_category not in ('ieee_member', 'non_member') then raise exception 'Choose IEEE student member or non-IEEE member.'; end if;
  if p_category = 'ieee_member' and (v_no is null or v_no !~ '^[0-9]{6,12}$') then
    raise exception 'Enter a valid IEEE membership number (6–12 digits).';
  end if;
  if v_utr !~ '^[A-Z0-9]{8,35}$' then
    raise exception 'Enter the UPI transaction ID / UTR exactly as shown in your payment app (8–35 letters or digits).';
  end if;
  if v_payer is null or length(v_payer) not between 2 and 80 then raise exception 'Enter the name of the person who paid.'; end if;
  if p_proof_path is null or p_proof_path !~ ('^' || p_team_id::text || '/[0-9a-f-]{36}\.(pdf|jpg|png|webp)$') then
    raise exception 'Upload the payment screenshot.';
  end if;

  select * into existing from public.team_payments where team_id = p_team_id for update;
  if found and existing.status = 'verified' then raise exception 'Your registration fee payment is already verified.'; end if;
  if exists (select 1 from public.team_payments where utr = v_utr and status <> 'rejected' and team_id <> p_team_id) then
    raise exception 'This transaction ID has already been submitted by another team.';
  end if;

  v_amount := case when p_category = 'ieee_member' then s.fee_ieee_member else s.fee_non_member end;

  insert into public.team_payments (
    team_id, category, ieee_membership_no, amount, utr, payer_name, proof_path, proof_file_name, proof_mime,
    status, submitted_by, submitted_at, reviewed_by, reviewed_at, review_note)
  values (
    p_team_id, p_category, case when p_category = 'ieee_member' then v_no end, v_amount, v_utr, v_payer,
    p_proof_path, left(p_proof_file_name, 200), left(p_proof_mime, 100), 'pending', auth.uid(), now(), null, null, null)
  on conflict (team_id) do update set
    category = excluded.category, ieee_membership_no = excluded.ieee_membership_no, amount = excluded.amount,
    utr = excluded.utr, payer_name = excluded.payer_name, proof_path = excluded.proof_path,
    proof_file_name = excluded.proof_file_name, proof_mime = excluded.proof_mime, status = 'pending',
    submitted_by = excluded.submitted_by, submitted_at = now(), reviewed_by = null, reviewed_at = null, review_note = null
  returning id into v_id;

  perform public.log_audit('payment.submitted', 'team_payment', v_id::text, p_team_id,
    jsonb_build_object('amount', v_amount, 'category', p_category, 'utr', v_utr));
  perform public.notify_team(p_team_id, 'payment', 'Registration fee submitted',
    format('Payment of ₹%s (UTR %s) was submitted and is awaiting verification.', v_amount, v_utr), '/dashboard/payment');
  return jsonb_build_object('payment_id', v_id, 'amount', v_amount, 'status', 'pending');
end $$;

-- ---------- Review (verification officer / administrator) ----------
create or replace function public.review_team_payment(p_payment_id uuid, p_action text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare p public.team_payments; t public.teams; v_note text := nullif(trim(coalesce(p_note, '')), '');
begin
  if not public.is_staff() then raise exception 'Only verification officers and administrators can review payments.'; end if;
  select * into p from public.team_payments where id = p_payment_id for update;
  if not found then raise exception 'Payment not found.'; end if;
  if p_action not in ('verify', 'reject') then raise exception 'Unknown action.'; end if;
  if p_action = 'reject' and v_note is null then raise exception 'Give a reason so the team can correct the payment.'; end if;
  update public.team_payments set
    status = case when p_action = 'verify' then 'verified' else 'rejected' end,
    reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(v_note, 500)
  where id = p.id;
  select * into t from public.teams where id = p.team_id;
  perform public.log_audit('payment.' || case when p_action = 'verify' then 'verified' else 'rejected' end,
    'team_payment', p.id::text, p.team_id, jsonb_build_object('amount', p.amount, 'utr', p.utr, 'note', v_note));
  if p_action = 'verify' then
    perform public.notify_team(p.team_id, 'payment', 'Registration fee verified',
      format('Your payment of ₹%s for "%s" is verified.', p.amount, t.name), '/dashboard/payment',
      'payment_verified', jsonb_build_object('team_name', t.name, 'amount', p.amount, 'utr', p.utr));
  else
    perform public.notify_team(p.team_id, 'payment', 'Registration fee needs attention',
      format('Your payment for "%s" could not be verified: %s', t.name, v_note), '/dashboard/payment',
      'payment_rejected', jsonb_build_object('team_name', t.name, 'amount', p.amount, 'reason', v_note));
  end if;
end $$;

revoke execute on function public.submit_team_payment(uuid, text, text, text, text, text, text, text) from public, anon;
revoke execute on function public.review_team_payment(uuid, text, text) from public, anon;
grant execute on function public.submit_team_payment(uuid, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.review_team_payment(uuid, text, text) to authenticated;

-- ---------- Eligibility now includes the verified payment ----------
create or replace function public.team_eligibility(p_team uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  s public.event_settings := public.settings();
  v_require boolean := s.require_institutional_verification;
  v_members int; v_leaders int; v_pending int; v_email int; v_inst int; v_issues text[] := '{}';
  v_payment text;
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
  select status into v_payment from public.team_payments where team_id = p_team;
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
  if s.payment_required and coalesce(v_payment, '') <> 'verified' then
    v_issues := v_issues || case coalesce(v_payment, '')
      when 'pending' then 'The registration fee payment is awaiting verification.'
      when 'rejected' then 'The registration fee payment was rejected. Submit a corrected payment.'
      else 'The registration fee has not been paid yet.' end;
  end if;
  return jsonb_build_object(
    'members', v_members, 'leaders', v_leaders, 'pending_invitations', v_pending,
    'emails_verified', v_email, 'institutions_approved', v_inst,
    'institutional_required', v_require,
    'min_team_size', s.min_team_size, 'max_team_size', s.team_size,
    'payment_required', s.payment_required, 'payment_status', coalesce(v_payment, 'not_paid'),
    'eligible', coalesce(array_length(v_issues, 1), 0) = 0,
    'issues', to_jsonb(v_issues));
end $$;

-- ---------- Email templates ----------
insert into public.email_templates (key, description, subject, body_html) values
  ('payment_verified', 'Registration fee payment verified.', 'Registration fee verified — {{event_title}}',
   '<p>Hi {{name}},</p><p>Your team''s registration fee payment of ₹{{amount}} (UTR {{utr}}) for <strong>{{team_name}}</strong> has been verified. The Team Leader can now submit the team registration once every member is verified.</p>'),
  ('payment_rejected', 'Registration fee payment rejected.', 'Action needed: registration fee — {{event_title}}',
   '<p>Hi {{name}},</p><p>We could not verify the registration fee payment for <strong>{{team_name}}</strong>.</p><p>Reason: {{reason}}</p><p>The Team Leader can submit a corrected payment from the dashboard.</p>')
on conflict (key) do nothing;

-- ---------- FAQ ----------
insert into public.faqs (question, answer, sort_order)
select 'Is there a registration fee?',
       'Yes. The registration fee is paid once per team: ₹349 if the Team Leader is an IEEE student member (IEEE membership number required) and ₹399 otherwise. The Team Leader pays by UPI from the dashboard, enters the UTR / transaction ID and uploads the payment screenshot; the organizers verify it before the team registration can be submitted.',
       1
where not exists (select 1 from public.faqs where question = 'Is there a registration fee?');
