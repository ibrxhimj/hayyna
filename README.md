# Hayyna (حيّنا): what's on in your town

**A year-round local layer for Al Dhafra's towns.** See what's on this week, join or list a club, and find verified public places to meet, in English and Arabic.
Tatweer Hackathon Edition 2 · Track 2: Community · Madinat Zayed and Al Dhannah (Ruwais) first.


**Try it:** [hayyna-nine.vercel.app](https://hayyna-nine.vercel.app)

- **Browse with no account.** Sign in with one tap only to RSVP, join or list a club.
- **Clubs come from real organisers.** List the game you already run, share the RSVP link in your WhatsApp group.
- **Safe by design.** Public places only, approval before anything goes public, private RSVP lists, no ID or address collected.

## Stack

| Part | Choice |
|---|---|
| App | Next.js 15 (App Router, TypeScript), installable as a web app |
| Styling | Tailwind CSS 4 + design tokens in `src/app/globals.css` |
| Motion | [Motion](https://motion.dev) springs (interruptible, velocity-aware sheets) |
| Data + sign-in | Supabase: Postgres with row-level security, Google + email/password |
| Hosting | Vercel |

## Run it now (demo mode, no setup)

```bash
npm install
npm run dev        # http://localhost:3000
```

With no Supabase keys the app runs in **demo mode**: a banner says so, listings are labelled samples, and nothing is saved.

## Go live

### 1. Supabase

1. Create a project at supabase.com (free tier).
2. **SQL editor:** run `supabase/migrations/0001_init.sql`, then `supabase/seed.sql`.
3. **Authentication → Providers → Email:** enable it and turn **off** "Confirm email".
   Supabase's built-in email only reaches your own team (2 emails/hour), so confirmation emails and magic links would never reach residents. Password sign-in with no confirmation needs no email at all.
4. **Authentication → Providers → Google:** enable it.
   - In Google Cloud Console, create an OAuth client (type: Web application).
   - Add the authorised redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`.
   - Paste the client ID and secret into Supabase.
5. **Authentication → URL configuration:**
   - Site URL: your Vercel URL.
   - Redirect URLs: `https://<your-domain>/auth/callback` and `http://localhost:3000/auth/callback`.

### 2. Environment

Copy `.env.example` to `.env.local` and fill in the values from Supabase → Project settings → API:

```
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
NEXT_PUBLIC_SITE_URL=https://<your-domain>
```

### 3. Deploy

Import the repo in Vercel and add the same three variables. Every push deploys.

### 4. Make the first moderator

Sign in once, then in the SQL editor run:

```sql
update public.profiles set is_moderator = true
where id = (select id from auth.users where email = 'you@example.com');
```

Moderators see **You → Moderation**, where they can approve or hide clubs and events and resolve reports.

## How the rules work

Everything is enforced in the database (`0001_init.sql`), not just the app:

- **Clubs.** New clubs start as *pending*. The creator becomes the organiser, and only a moderator can make a club *live*.
- **Meetups.** A meetup posted by the organiser of a live club goes live at once. Any other event waits for a moderator.
- **Joining.** Joining an open club approves you straight away. Joining an approval club makes you *pending* until the organiser approves.
- **WhatsApp links.** A club's WhatsApp group link lives in `club_private`, so only approved members can read it.
- **RSVPs.** Lists are private: the public views `event_counts` and `club_counts` expose numbers only. Organisers can't see who is going either.
- **Profiles.** Profiles are private. People can't make themselves moderators: only listed columns are writable.

Test the rules against any throwaway Postgres (it recreates the schema, so never point it at a real project):

```bash
pip install "psycopg[binary]"
python supabase/tests/rls_test.py "postgresql://postgres@localhost:5432/postgres"   # 55 checks
```

## Project layout

```
src/app/                 pages (this week, clubs, places, you, event and club pages, forms, admin)
src/app/actions.ts       server actions: RSVP, join, create, report, moderate, preferences
src/components/          Sheet (spring physics), TabBar, PageHeader, cards, forms
src/lib/data.ts          data access (Supabase, or demo data when no keys are set)
src/lib/i18n/            en.ts, ar.ts: add a language by adding one file
supabase/migrations/     schema, row-level security, triggers
supabase/seed.sql        verified public venues and official events only (never clubs)
supabase/tests/          row-level security test (55 checks)
```

## Design notes

The interface follows Apple's fluid-interface principles, translated for the web:

- **Press feedback.** It lands on pointer-down, not on release.
- **Sheets.** They track the finger 1:1, rubber-band at the top, and project momentum on release. They hand the finger's velocity to the spring, so there's no seam between dragging and animating. They can be grabbed mid-animation, and they leave the way they came.
- **Springs.** They're critically damped by default. A little bounce is used only after a flick.
- **Translucent chrome.** The header and tab bar are translucent, with content scrolling underneath. The compact header and its edge fade appear only once content passes under them.
- **Typography.** The system font, with size-specific tracking (tight large titles, no tracking on Arabic) and taller leading for Arabic.
- **Accessibility settings.** Reduced motion gets cross-fades instead of springs. Reduced transparency and increased contrast get solid surfaces.
- **Right-to-left.** Arabic is fully right-to-left. User-written text is direction-isolated, so English titles inside the Arabic interface keep correct punctuation.

## Next (bonus, after the core works)

1. Hindi, Urdu and Malayalam: add `hi.ts`, `ur.ts` and `ml.ts` (Urdu is right-to-left) and register them in `src/lib/i18n/index.ts`. Have native speakers check them.
2. Partner perk screen: a "Verified Hayyna meetup attendee" page for people with an RSVP at a partner venue that day.

## Before launch

- A native speaker reviews `src/lib/i18n/ar.ts`.
- The content team adds 15–20 real December events and 8–12 verified venues per town to `seed.sql`, each with a source, and sets `verified_at`.

## Privacy

Nicknames only, no ID numbers, addresses or exact locations. RSVP lists are private. The repository holds code, seed data and anonymised counts only.
## Existing solutions

- **Official tourism and festival channels** list major events for visitors, not the weekly games, classes and groups residents run.
- **General apps such as Meetup and Facebook Groups** are not built around Al Dhafra's towns, verified public venues or Arabic.
- **Private WhatsApp groups** are where most local groups already live, but newcomers cannot find or join them.

Hayyna's difference: one town-first list of what's on this week, in English and Arabic, at verified public places only, with moderator approval and private RSVP lists. It works alongside WhatsApp (share links, approved access to a club's group) rather than replacing it.

## AI tools used

- Claude (Anthropic): design review, drafting the app code, database rules and tests, documentation, and the demo video.
## Licence

MIT
