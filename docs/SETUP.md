# Setup

## Prerequisites
- Node.js 20.9+ (tested with Node 24) and npm
- A Supabase project (free tier works for development)
- Optional: a Resend account with a verified sending domain

## 1. Install
```bash
git clone https://github.com/prangaik-41/Hackthon_IEEE_SU.git
cd Hackthon_IEEE_SU
npm install
cp .env.example .env.local
```
Fill in `.env.local` (see [INTEGRATIONS.md](INTEGRATIONS.md) for where each value comes from).

## 2. Database
Apply the migrations **in order** to your Supabase project. Either:

- **Supabase CLI:** `npx supabase link --project-ref <ref>` then `npx supabase db push`, or
- **SQL editor:** paste and run each file in `supabase/migrations/` from `…000001_schema.sql` to
  `…000007_rounds_events_theme.sql` (three rounds, stage tracker, previous events, social links).

The seed migration creates the settings row, the 9 process steps, timeline milestones (without dates),
two rounds, the suggested evaluation criteria and weights, FAQ entries and email templates. No dates,
prizes, eligibility claims or categories are invented.

## 3. Supabase Auth configuration (Dashboard → Authentication)
1. **URL configuration:** Site URL = your `NEXT_PUBLIC_SITE_URL`; add `http://localhost:3000/**` and your
   production URL `/**` to Redirect URLs.
2. **Email provider:** enable *Confirm email*. Minimum password length 8.
3. **Email templates:** paste `supabase/templates/confirmation.html` into *Confirm signup*,
   `recovery.html` into *Reset password* and `email_change.html` into *Change email address*. These send
   a verification link to `https://ieee-project-exhibition.vercel.app/auth/confirm?token_hash=…` (the live address is written into the templates, so links never point to localhost); after clicking it the participant sees "You have been verified" and is taken to the sign-in page. Also set Authentication → URL Configuration → Site URL to the live address.
4. **SMTP (recommended):** Project Settings → Auth → SMTP → use Resend SMTP (`smtp.resend.com`, port 465,
   user `resend`, password = Resend API key) so auth emails share your verified domain and avoid the
   default Supabase email rate limit.

## 4. Admin account initialization
Create the first Super Administrator (creates the account with a confirmed email if it does not exist):
```bash
npm run admin:init -- admin@your-domain.org "StrongPassw0rd!" "Organizer Name"
```
Alternative (SQL editor), for an account that already signed up:
```sql
update public.users set role = 'super_admin' where lower(email) = 'admin@your-domain.org';
```
Then sign in at `/login` → you land on `/admin`. Use **Users & Roles** to grant Competition
Administrator, Verification Officer and Jury roles to other accounts (they must sign up first).

## 5. First-time configuration checklist (Admin → …)
1. **Event settings:** dates, venue, deadlines, contact email, social links, signatory, eligibility text,
   then tick *Registration unlocked*.
2. **Categories:** add and activate the official themes.
3. **Rounds & Criteria:** confirm weights/max scores and tie-break order.
4. **Timeline, Process & FAQ:** review public content; set dates on the three rounds in *Rounds & Criteria*.
5. **Previous Events:** add new branch events. Put photos in `public/events/` (then redeploy) or use https image URLs (e.g. upload to the `public-assets` bucket). Instagram does not allow automated photo import, so Instagram photos must be added this way.
6. **Current competition stage:** move the homepage tracker (Registration → Round 1 → Round 2 → Round 3 → Results) in Event settings as the competition progresses.
7. **Email templates:** adjust wording if desired.

## 6. Run
```bash
npm run dev        # http://localhost:3000
```
Without email credentials, invitation links are shown to the Team Leader so the flow can be tested;
other emails are recorded in the outbox as "skipped".
