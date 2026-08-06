# Deploy

The app runs with an empty `.env`. Each backend feature turns on when you add its keys,
and hides itself when they're missing. Copy `.env.example` to `.env` for local dev, and
set the same variables in your host (Vercel shown below).

## Vercel

1. Push the repo to GitHub and import it in Vercel. The defaults (Next.js) are correct.
2. Add the environment variables below under Settings → Environment Variables.
3. `NEXT_PUBLIC_FORMSPREE_ID` is inlined at build time, so a change to it needs a
   redeploy, not just a restart.

## Environment variables

| Variable | Enables | Notes |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` | guestbook wall, visitor counter, live presence | Free via Vercel Marketplace → Upstash, or console.upstash.com. Also accepts `KV_REST_API_URL`. |
| `UPSTASH_REDIS_REST_TOKEN` | (same) | Also accepts `KV_REST_API_TOKEN`. |
| `GUESTBOOK_ADMIN_KEY` | archive export + manual digest | Any long random string. |
| `NEXT_PUBLIC_FORMSPREE_ID` | contact form + guestbook fallback | The id after `/f/` in your Formspree endpoint. Build-time inlined. |
| `GUESTBOOK_RL_MAX` | post limit per IP per day | Optional, default 1 (one note + one painting). |
| `CRON_SECRET` | daily guestbook digest | Required for the digest cron. Vercel sends it as a bearer token. |
| `GUESTBOOK_DIGEST_FORMSPREE_ID` | separate inbox for the digest | Optional. Isolates wall email from the contact form's quota. Falls back to `NEXT_PUBLIC_FORMSPREE_ID`. |

## Upstash (guestbook + counters)

Create a Redis database (Upstash, free tier is plenty), copy the REST URL and token into
the two `UPSTASH_*` variables. Without them, the guestbook falls back to a moderated
Formspree form and the visitor counter hides.

## Formspree (contact + guestbook mail)

Create a free Formspree project and put its id in `NEXT_PUBLIC_FORMSPREE_ID`. Without it,
the contact form and the guestbook's moderated fallback render a short note instead.

The wall does **not** email one message per post; that would exhaust Formspree's free
tier (50/mo), which the contact form shares. Instead a daily cron sends one digest. For
full isolation, create a second Formspree project and set `GUESTBOOK_DIGEST_FORMSPREE_ID`
to it, so wall activity can never crowd out contact mail.

## The digest cron

`vercel.json` registers a daily cron hitting `/api/guestbook/digest`. It's set to
`0 23 * * *` (23:00 UTC), an hour before midnight in the default `UTC` timezone, so the
email lands while that day's wall is still up. If you change `site.timezone`, change this
cron time to match (it should fire ~1 hour before midnight in your zone). Set
`CRON_SECRET` so only the cron (or a manual `?key=<admin key>` call) can trigger it. On
Vercel's Hobby plan a once-daily cron is within limits.

You can trigger it manually to test:

```
https://your-domain/api/guestbook/digest?key=<GUESTBOOK_ADMIN_KEY>
```

It returns `{"sent":true,...}`, or `{"sent":false,"reason":"empty"}` when the day had no
posts. Add `&day=YYYY-MM-DD` to send a specific day.

## One build-time caveat

`src/app/opengraph-image.tsx` fetches Google Fonts at build time to render the share
card. A fully offline build fails there. On Vercel (which has network) this is a
non-issue; only matters for sandboxed local builds.
