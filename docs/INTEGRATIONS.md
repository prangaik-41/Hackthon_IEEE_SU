# Integrations & required credentials

| Integration | Used for | Variables | Where to get them | Required? |
|---|---|---|---|---|
| Supabase | Database, Auth, Storage | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | **Yes** |
| Supabase service role | Email outbox worker, cron, public showcase image URLs, orphan-file cleanup, admin init script | `SUPABASE_SERVICE_ROLE_KEY` | Same page (secret) — **server only** | Yes for email/cron/showcase |
| Resend | Transactional email (invitations, reviews, submissions, reminders, results, certificates) | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` | resend.com → API Keys; verify your sending domain | Strongly recommended |
| Supabase Auth SMTP | Signup verification links and password reset emails | Configured in Supabase dashboard (can use Resend SMTP) | Supabase → Auth → SMTP | Recommended for production |
| Vercel Cron (or any scheduler) | Deadline reminders, scheduled announcement emails, outbox retries | `CRON_SECRET` | Generate a long random string | Recommended |
| Site URL | Links in emails, QR codes, certificate verification URLs | `NEXT_PUBLIC_SITE_URL` | Your production domain | **Yes** |
| Google Fonts (build time) | Space Grotesk & Inter via `next/font` (self-hosted at build) | — | — | Automatic |

Nothing else is needed: PDFs (pdf-lib), QR codes (qrcode) and charts (Recharts) run locally.

### Behaviour when a service is missing
- **No Supabase env:** the public site renders with placeholders; all account features are unavailable.
- **No Resend:** emails are recorded in `email_outbox` as `skipped`; invitation links are shown to the Team
  Leader for manual sharing (joining still requires the invited, verified email).
- **No service-role key:** email outbox and cron are disabled; showcase images are not shown publicly.
