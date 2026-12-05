# Testing

## Automated

| Command | What it verifies |
|---|---|
| `npm run test:db` | Applies **every migration** to an embedded PostgreSQL (PGlite) with Supabase-compatible `auth`/`storage` stubs and roles, then runs 22 scenario tests against the real RPCs and RLS policies as `anon` / `authenticated` users |
| `npm run typecheck` | Strict TypeScript across the app |
| `npm run build` | Production build of all 75 routes |
| `npm run test:desktop` | With the app running, audits 1280×720, 1366×768, 1440×900, 1536×864, 1600×900, 1920×1080 and 2560×1440: overflow, navbar collisions/wrapping, clipped text, and that the homepage hero (text, CTA and competition track) fits the first screen; saves screenshots to `docs/screenshots/desktop/` |
| `npm run test:responsive` | With the app running (`BASE_URL=…`), loads public pages at 390×844, 820×1180 and 1440×900 using Chrome device emulation, fails on horizontal overflow or 5xx, saves screenshots to `docs/screenshots/` |

Latest results (development machine): DB tests **23 passed / 0 failed**; typecheck clean; build OK;
responsive **51/51 page-viewport checks passed** (17 pages × 3 viewports, including `/events`).

## Acceptance test matrix

| # | Scenario | Automated coverage | Manual check in the UI |
|---|---|---|---|
| 1 | Team created with unique Team ID | `TEST 1` (`IEEE-PEIP-2026-0001`) | Wizard success screen |
| 2 | Leader invites up to three students | `TEST 2` (3 pending, token lookup, unknown token rejected, token hash unreadable) | `/dashboard/team` |
| 3 | Cannot submit while an invitation is pending / below 2 members | `TEST 3` + *Team size* test (solo refused, 2-member team accepted, >4 refused, admin limits) | Submit button disabled + checklist |
| 4 | No joining without accepting | `TEST 4` (wrong email, no consent, direct insert all rejected) | `/invite/[token]` |
| 5 | Unverified member blocks full verification | `TEST 5` (status `partially_verified`) + unverified-email acceptance blocked | Verification table |
| 6 | One active team per participant | `TEST 6` + superseded invitations; duplicate PRN and team name rejected | Error toasts |
| 7 | Rejected document can be resubmitted | `TEST 7` (reject → re-upload → pending → approve; self-review blocked) | `/dashboard/verification` |
| 8 | Leader submits project when eligible | `TEST 8` (required files enforced; member blocked; Submission ID) | `/dashboard/project` |
| 9 | Jury cannot access unassigned project | `TEST 9` (rows, storage objects, RPC; COI required; weighted score 80) | `/jury/evaluate/<other id>` → 404 |
| 10 | Admin reviews, approves, rejects, shortlists | `TEST 10` (+ shortlist emails queued) | `/admin/teams/[id]`, `/admin/results` |
| 11 | Results hidden until published | `TEST 11` | `/results` |
| 12 | Certificate verifiable publicly | `TEST 12` (unapproved team refused; fake ID not found) | `/verify` |
| 13 | Member cannot use admin functions | `TEST 13` (RPCs, role escalation, settings, outbox, audit) | `/admin` → `/forbidden` |
| 14 | No access to others' documents | `TEST 14` (table + storage objects; staff can access) | `/api/files` returns 404 |
| 15 | Mobile, tablet, desktop | `tests/visual/responsive.mjs` | Real devices recommended |

Additional DB tests: email verification ≠ institutional verification; deadlines and registration lock;
member changes locked after submission; rate limiter; audit-log completeness; anonymous access limited to
approved public data.

## Manual end-to-end script (staging)
Use up to five browser profiles (leader, one to three members, admin) plus a jury account:
1. Leader signs up, verifies by clicking the email link, signs in, creates the team with one to three member emails (teams have 2–4 innovators).
2. Each member opens their invitation, signs up with the invited email, verifies, accepts.
3. Everyone uploads an ID; the officer rejects one with a reason; that member re-uploads; officer approves.
4. Leader submits registration; admin requests correction; leader resubmits; admin approves.
5. Leader saves project draft, uploads abstract + presentation (try renaming a `.txt` to `.pdf` — it is
   refused by the signature check), submits, downloads the receipt.
6. Admin assigns a jury member; jury declares no conflict, scores, submits.
7. Admin shortlists, adds a result, publishes results, issues certificates.
8. A visitor verifies the certificate ID and scans the team QR.
