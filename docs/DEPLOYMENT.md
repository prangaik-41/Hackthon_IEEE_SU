# Deployment (Vercel + Supabase)

1. **Supabase (production project):** apply all migrations (`npx supabase db push`), configure Auth URLs,
   templates and SMTP as in [SETUP.md](SETUP.md). Enable Point-in-Time Recovery / backups on paid plans.
2. **Vercel:** import the GitHub repository. Framework preset: Next.js. Node 20+.
3. **Environment variables** (Production + Preview):
   `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO` (optional), `CRON_SECRET`.
   Mark the service-role key and Resend key as *Sensitive*. Never prefix them with `NEXT_PUBLIC_`.
4. **Cron:** `vercel.json` schedules `/api/cron` daily at 03:30 UTC (09:00 IST), the Hobby-plan limit.
   On Pro, change the schedule to hourly (`0 * * * *`) so scheduled-announcement emails and reminders go
   out promptly. Any external scheduler can call `GET /api/cron` with `Authorization: Bearer $CRON_SECRET`.
   Transactional emails are also flushed immediately after each user action.
5. **Domain & HTTPS:** add the custom domain in Vercel; update `NEXT_PUBLIC_SITE_URL` and Supabase Site URL.
6. **Initialize the admin** against production: run `npm run admin:init` locally with production env
   values, or use the SQL alternative.
7. **Smoke test:** sign up → verify → create team → invite → accept from a second account → upload ID →
   approve as officer → submit registration → approve → submit project → assign jury → evaluate →
   publish results → issue certificate → verify certificate publicly.

### Capacity notes
- All list pages paginate or limit queries; heavy aggregations run in a single SQL function (`admin_stats`).
- Uploads go directly to Storage, so file size is not limited by serverless request bodies.
- Indexes exist on every foreign key used for filtering (status, category, team, user, publish date).
- Rate limiting is stored in Postgres, so it works across serverless instances.
- For thousands of participants, the Supabase Pro tier (connection pooling, larger storage) is recommended.

### Security headers
`next.config.ts` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
`Permissions-Policy` and HSTS on every response.
