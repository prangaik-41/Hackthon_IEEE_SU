# Architecture

## 1. System overview

```
Browser ──► Next.js 16 (Vercel / Node)
             ├─ proxy.ts ............ refreshes Supabase session, guards /dashboard /admin /jury
             ├─ Server Components ... read data with the *user's* session (RLS applies)
             ├─ Server Actions ...... validate (Zod) → rate-limit → call SECURITY DEFINER RPC
             ├─ Route handlers ...... PDFs, CSV exports, signed file links, cron
             └─ Service-role client . server-only: email outbox, cron, showcase images, file cleanup
                    │
                    ▼
           Supabase ─ PostgreSQL (schema, RPCs, triggers, RLS)
                    ─ Auth (email/password, confirmations, recovery)
                    ─ Storage (verification-documents, project-files, public-assets)
                    │
                    ▼
           Resend (transactional email)    Vercel Cron → /api/cron
```

**Design principle — the database is the source of truth for every rule.** All competition-state changes
(team creation, invitations, acceptance, verification reviews, submissions, evaluations, results,
certificates) run inside `SECURITY DEFINER` PL/pgSQL functions that check `auth.uid()` and the caller's
role, take row locks, and execute in one transaction. Clients cannot insert/update those tables directly
(privileges revoked; RLS has no write policies). The UI therefore cannot bypass a rule, and concurrent
requests (e.g. one student accepting two invitations at once) are resolved by constraints.

## 2. Roles & access

| Role | Stored as | Capabilities |
|---|---|---|
| Super Administrator | `users.role = super_admin` | Everything, incl. granting admin roles and deactivating accounts |
| Competition Administrator | `competition_admin` | Configure event, review teams, projects, jury, results, certificates, exports |
| Verification Officer | `verification_officer` | Verification desk only (view documents, approve / reject / request resubmission) |
| Jury / Evaluator | `jury` + `jury_members` row | Only assigned projects; scoring; own evaluations |
| Team Leader | `team_members.role = leader` | Manage team, invite/replace members, submit registration and project |
| Team Member | `team_members.role = member` | View team & project, own verification, accept/decline, leave (before lock) |

Helper functions used by RLS: `is_admin()`, `is_staff()`, `is_jury()`, `is_team_member(team)`,
`is_team_leader(team)`, `shares_team_with(user)`, `is_assigned_jury_for_project(project)`.

## 3. Database schema

Migrations: `supabase/migrations/` (applied in filename order).

| # | Table | Purpose / key constraints |
|---|---|---|
| 1 | `users` | Mirror of `auth.users` + `role`, `is_active`, `email_verified_at`. Unique `lower(email)`. Trigger blocks clients changing role/email/verification |
| 2 | `participant_profiles` | Name, mobile, college, department, year, **enrollment/PRN (unique, normalised)**, LinkedIn, personal email |
| 3 | `teams` | `team_code` unique (prefix-year-seq), unique `lower(name)`, `status` (10 states), leader, review fields, `member_changes_unlocked` |
| 4 | `team_members` | `unique(user_id)` (one active team per participant), `unique(team_id, slot)`, one leader per team (partial unique), slot 1 = leader, 2–4 = members |
| 5 | `team_invitations` | Slot 2–4, invitee details, **SHA-256 token hash** (raw token only in email), status, expiry; unique pending per slot and per email per team; token hash column not readable by clients |
| 6 | `participant_verifications` | `email_status` and `institution_status` **separately**, reviewer, timestamps, reason, notes |
| 7 | `verification_documents` | Every upload (history), status, reviewer, reason, notes |
| 8 | `competition_categories` | Title, description, eligibility, project/submission requirements, evaluation notes, icon/image, active |
| 9 | `projects` | One per team, all project fields, `submission_code`, status, version, showcase flags, edit unlock |
| 10 | `project_submissions` | Immutable versions: snapshot JSON + file list + timestamp |
| — | `project_files` | Uploaded documents by kind (abstract / report / presentation / image / additional) |
| 11 | `competition_rounds` | Three rounds with `round_no` and `mode`: 1 Online, 2 PPT Submission, 3 Offline |
| 12 | `jury_members` | Jury profiles |
| 13 | `jury_assignments` | `unique(jury, project, round)` |
| 14 | `evaluation_criteria` | Weight, max score, optional round |
| 15 | `evaluations` | One per assignment; COI declaration, conflict flag, comments, weighted score |
| 16 | `evaluation_scores` | Per-criterion score + comment |
| — | `results` | Position / award per project, publication state |
| 17 | `announcements` | Category, audience, `publish_at` (scheduling), pin, email flag |
| 18 | `notifications` | In-platform notification centre |
| 19 | `certificates` | Unique unguessable code, type, recipient snapshot, revocation |
| 20 | `audit_logs` | Actor, action, entity, team, JSON details |
| 21 | `event_settings` | Singleton configuration (dates, rules, limits, prefixes, contact, flags). `team_size` constrained to 4 |
| — | `faqs`, `timeline_events`, `process_steps` | Configurable public content |
| — | `past_events` | Previous IEEE SB events (title, date, category, mode, venue, summary, highlights, guests, cover, gallery, source post) for the homepage slider and `/events` |
| — | `email_templates`, `email_outbox` | Editable templates; transactional outbox |
| — | `id_counters`, `rate_limits`, `sent_reminders` | Sequential IDs, rate limiting, reminder de-duplication |

### Team status engine

`compute_team_status()` derives the status from facts; `recompute_team_status()` is called after every
relevant change (membership, invitation, verification, email confirmation):

| Condition | Status |
|---|---|
| Leader only, no pending invitations | Draft |
| Leader only, invitations pending | Invitation Pending |
| 2–3 members | Awaiting Member Confirmation |
| 4 members, none fully verified | Verification Pending |
| 4 members, some fully verified | Partially Verified |
| 4 members, all email-verified **and** (if mandatory) institution-approved | Fully Verified |
| Leader submits (eligibility re-checked) | Registration Submitted |
| Admin decisions | Approved / Rejected / Requires Correction |

### Key RPCs

`create_team` (team + leader + up to 3 invitations, atomic) · `create_invitation` · `resend_invitation` ·
`cancel_invitation` · `get_invitation` (by token hash) · `accept_invitation` (consent + matching verified
email + supersedes other invitations) · `decline_invitation` · `remove_team_member` · `leave_team` ·
`team_eligibility` · `submit_team_registration` · `admin_review_team` · `register_verification_document` ·
`review_verification_document` · `save_project` · `register_project_file` · `submit_project` ·
`admin_update_project` · `admin_assign_jury` · `save_evaluation` · `project_rankings` ·
`admin_upsert_result` · `admin_publish_results` · `issue_certificates` · `verify_certificate` ·
`public_team_info` · `public_projects` · `admin_stats` · `admin_set_user_role` · `check_rate_limit` ·
`enqueue_deadline_reminders` · `dispatch_announcement_emails` · `claim_email_batch`.

## 4. Storage & file security

| Bucket | Path | Read | Write |
|---|---|---|---|
| `verification-documents` (private, 5 MB, PDF/JPG/PNG) | `{user_id}/{uuid}.{ext}` | owner, staff | owner |
| `project-files` (private, 25 MB) | `{team_id}/{uuid}.{ext}` | team, staff, assigned jury | leader (or members if allowed) |
| `public-assets` (public) | any | everyone | admins |

Upload flow: server action validates type/size → creates a **signed upload URL** with the user's session
(Storage RLS applies) → browser uploads directly (no 4.5 MB serverless body limit) → server reads the
first bytes and verifies the **file signature** matches the declared type → RPC records it (re-checking
size from storage metadata). Mismatches are deleted. Downloads go through `/api/files`, which issues a
5-minute signed URL only if Storage RLS allows the caller.

## 5. Route map

**Public:** `/` · `/about` · `/competition` · `/categories` · `/timeline` · `/rules` · `/faq` · `/contact` ·
`/announcements` · `/showcase` · `/showcase/[id]` · `/results` · `/verify` · `/verify/certificate?code=` ·
`/verify/team/[code]` (QR target) · `/privacy` · `/terms` · `/register-team` (smart entry)

**Auth:** `/login` · `/register` · `/verify-email` (link instructions + resend) · `/forgot-password` · `/reset-password` ·
`/auth/confirm` · `/auth/signout` · `/invite/[token]` · `/invite/review/[id]`

**Participant (`/dashboard`):** overview · `team` · `team/create` · `verification` · `project` ·
`project/submission` · `timeline` · `announcements` · `results` · `certificates` · `notifications` ·
`profile` · `help`

**Admin (`/admin`):** overview · `analytics` · `teams` · `teams/[id]` · `verification` ·
`verification/[userId]` · `projects` · `projects/[id]` · `jury` · `results` · `certificates` ·
`announcements` · `email-templates` · `settings` · `categories` · `evaluation` · `content` · `users` ·
`audit` · `exports` · `notifications` (verification officers see only the verification desk)

**Jury (`/jury`):** assigned projects · `evaluate/[assignmentId]` · `history` · `notifications`

**API:** `/api/files` · `/api/team/confirmation` · `/api/project/receipt` · `/api/certificates/[code]` ·
`/api/admin/export/[kind]` · `/api/cron`

## 6. User journeys

1. **Leader:** register → verify email → *Register Your Team* wizard (team info → leader details → three
   members → review) → Team ID issued, invitations emailed → upload institutional proof → monitor the
   four-slot verification table → submit registration → admin approval → project draft, uploads, submit →
   track evaluation/shortlist → results → certificates.
2. **Member:** opens invitation link → creates/signs in to an account with the invited email → verifies
   email → reviews team and own details → explicitly confirms → joins → uploads institutional proof.
3. **Verification officer:** queue → document preview → approve / reject / request resubmission with reason.
4. **Admin:** configure settings, categories, dates, criteria → review teams → assign jury → rankings →
   shortlist → publish results → issue certificates → export data.
5. **Jury:** assigned list → declare COI → score criteria (live weighted preview) → submit.

## 7. UI design system — “Sanjivani × IEEE — Ignite Innovation”

- **Palette (from the official marks):** Sanjivani Navy `#0A1F44` / `#061430`, Midnight `#11295A`,
  IEEE Blue `#00629B`, Electric `#1565D8`, Sky `#3DC1F2`, Torch Flame `#F7941D` → `#FFB547` → `#E8590C`,
  Light `#F4F7FC` (Tailwind 4 `@theme` tokens in `src/app/globals.css`).
- **Typography:** Sora (display), Inter (body) via `next/font`.
- **Identity:** all three official logos grouped top-left (`LogoCluster`); utility bar with LinkedIn/Instagram;
  flame-gradient CTAs and headline; IEEE “kite” diamond lattice pattern; navy glass panels.
- **Motifs:** cross-fading Ken-Burns hero of real branch event photos, competition track line with animated
  progress, auto-sliding events carousel, two-row photo marquee, scroll reveals; all honour
  `prefers-reduced-motion`; content stays visible without JavaScript.
- **Components:** `src/components/ui` (buttons, cards, badges, status badges, form fields, alerts, tables,
  stat cards, progress, `ActionForm` with toasts + accessible confirmation `<dialog>`).
- **Accessibility:** skip link, labelled inputs with inline errors, `aria-current`, focus rings, keyboard-
  operable menus/dialogs, chart text alternatives, status announced with `aria-live`.
