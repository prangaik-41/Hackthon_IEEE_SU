# IEEE INNOVATE 2026 — Section-Level Project Exhibition & Innovation Pitch

Official competition platform.

**IEEE Student Branch, Sanjivani University · IEEE Region 10**
*“From Ideas to Engineering Impact.”*

A full-stack competition management platform: public event website, verified **2–4 member** team
registration, individual email + institutional verification, project submission, jury evaluation,
shortlisting, public results, certificates with public verification, notifications, analytics and exports.

![Homepage](docs/screenshots/home-desktop.png)

![Previous events](docs/screenshots/events-desktop.png)

## Highlights

| Area | What is implemented |
|---|---|
| Theme | “Sanjivani × IEEE — Ignite Innovation”: Sanjivani navy, IEEE blue and the Sanjivani torch-flame orange, Sora + Inter, IEEE-diamond pattern; all three official logos together in the top-left |
| Schedule (IEEE INNOVATE 2K26) | Round 1 Registration **4 – 18 Dec 2026** (open now) → Round 2 Second Round **18 – 22 Dec 2026** → Round 3 **Grand Finale (Offline) 27 Dec 2026** at Sanjivani University; the homepage track and countdown advance automatically by date |
| Registration fee | One UPI payment per team — **₹349** if the Team Leader is an IEEE student member (membership no. required), **₹399** otherwise; QR / UPI link, UTR + screenshot upload, verified on *Admin → Payments*; required before team registration; all values editable in *Event settings* |
| Competition format | Three rounds — **Round 1 Online → Round 2 PPT Submission → Round 3 Offline** — with a homepage progress line driven by *Admin → Event settings → Current competition stage* |
| Previous events | Auto-sliding events carousel, sliding photo strip and `/events` page, seeded with 7 events and photos from the branch’s public LinkedIn page; editable in *Admin → Previous Events*; LinkedIn & Instagram linked site-wide |
| Public site | Photo-backdrop hero with live countdown (once a date is set), about, highlights, dynamic categories (placeholder until announced), 9-step process, timeline, weighted evaluation criteria, FAQ, announcements, showcase with search, results, certificate & team verification, privacy & terms |
| Auth | Supabase Auth email/password, email verification by link (then sign in), login, forgot/reset password, session refresh via `proxy.ts`, rate-limited server actions |
| Roles | Super Administrator, Competition Administrator, Verification Officer, Jury/Evaluator, Team Leader, Team Member (leader/member derived from team membership) |
| Teams of 2–4 | Multi-step wizard with add/remove member slots (state preserved), team size limits configurable by admins within 2–4 and enforced in the database, atomic team + invitations creation, Team ID `IEEE-PEIP-2026-0001` (configurable), secure hashed invitation tokens, consent-based acceptance with matching verified email, resend/cancel/replace/leave, deadline locks, admin unlocks, full audit trail |
| Verification | Email (synced from Supabase Auth) and institutional document review tracked **separately**; approve / reject / request resubmission with reviewer, timestamp, reason and notes; private storage with RLS |
| Projects | Full registration form, drafts, direct-to-storage uploads with server-side magic-byte validation, required-file rules, deadline enforcement, versioned submissions, Submission ID, PDF receipt |
| Jury | Assigned projects only, conflict-of-interest declaration, configurable criteria/weights/max scores, drafts, final submit, automatic weighted score, history; other jurors' scores hidden unless permitted |
| Results | Rankings (overall & category-wise) with configurable tie-breaks, shortlisting, result entries, publish/unpublish control |
| Certificates | Participation / Finalist / Winner / Special Recognition PDFs with official logos, QR & unique ID; issued only to approved, fully verified teams; public verification; revocation |
| Communication | Transactional email outbox (Resend), editable branded templates, in-platform notification centre, scheduled announcements, deadline reminders via cron |
| Admin | Overview stats & charts, analytics, team management & manual creation, verification desk, projects, jury, results, certificates, settings, content, users & roles, email templates, audit log, CSV exports |

## Quick start

```bash
npm install
cp .env.example .env.local        # fill in Supabase + Resend values
# apply supabase/migrations/*.sql to your Supabase project (see docs/SETUP.md)
npm run admin:init -- admin@your-domain.org "StrongPassw0rd" "Your Name"
npm run dev
```

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system architecture, database schema, roles, routes, UI design system
- [docs/SETUP.md](docs/SETUP.md) — local setup, Supabase configuration, admin initialization
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — production deployment (Vercel + Supabase)
- [docs/TESTING.md](docs/TESTING.md) — automated tests and the acceptance-test matrix
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) — external services and required credentials

## Tech stack

Next.js 16 (App Router, Server Actions, `proxy.ts`) · React 19 · TypeScript · Tailwind CSS 4 · Framer Motion ·
Lucide · Supabase (PostgreSQL, Auth, Storage, RLS) · Resend · Recharts · pdf-lib · qrcode · Zod.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop / build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run test:db` | Runs all migrations in embedded PostgreSQL (PGlite) and executes the DB acceptance tests |
| `node tests/visual/link-check.mjs` | Crawls every public page and internal link (set `BASE_URL` to test the live site) |
| `npm run test:responsive` | Mobile / tablet / desktop overflow checks + screenshots (needs a running server and Chrome) |
| `npm run admin:init` | Create or promote the first Super Administrator |

## Branding

Official marks in `public/brand/` were supplied by the organizers and appear in this order: 1. Sanjivani University
(`su-logo.png`), 2. IEEE Region 10 Student Activities Committee (`ieee-r10-sac.png`, plus `ieee-r10-sac-white.png`
for dark backgrounds), 3. IEEE Student Branch Sanjivani University (`ieee-sb.png`), 4. IEEE SDG Club Sanjivani
University (`ieee-sdg-club.png`). Replace them there if updated artwork is issued.
