# OS Portfolio

A personal portfolio built as a small operating system. A typewriter boot screen
that greets you by your own clock, a menu bar, draggable windows, a dock, and a ledger
of work styled like a newspaper masthead. Each product in the dock carries its own
branding inside its window; the OS chrome never absorbs it. On mobile it becomes a
phone OS with app tiles.

It is also inhabited. A walkman plays a real YouTube playlist and keeps playing when you
close it. Visitors can leave notes and drawings on a live guestbook wall. The ledger
prints itself into a newspaper front page (PNG). There is a terminal with hidden files,
a discovery log that tracks what you've found, a trash bin that refuses to empty, and an
optional pixel-sprite companion that walks the window title bars.

Everything shipped here is placeholder. It runs out of the box, then you make it yours.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind 4 · framer-motion · Formspree ·
Upstash Redis. All UI sounds are synthesized with WebAudio (no audio files). The share
card and the print edition are drawn from code (no design tools).

## Quick start

```bash
npm install
npm run dev     # http://localhost:3000
```

It runs with no configuration. The live features (guestbook, visitor counter, contact
form) stay dormant until you add the env vars in [DEPLOY.md](./DEPLOY.md); each missing
piece hides itself rather than erroring.

## Make it yours

See [SETUP.md](./SETUP.md) for the full walkthrough. The short version:

- `src/config/site.ts` — name, brand, tagline, domain, boot quote, playlist, timezone.
  One file, everything derives from it.
- `src/utils/os-data.ts` — all the content: ledger rows, writing, projects, links.
- `src/components/os/apps/ProductApps.tsx` — the example product windows.
- `public/assets/avatar.png` and `favicon.png` — swap for your own.
- The desk companion is off by default; see `src/components/os/cat/sprites.ts` to draw
  your own creature and turn it on.

## Where things live

- `src/config/site.ts` — identity and service config
- `src/utils/os-data.ts` — all site content
- `src/components/os/apps/manifest.tsx` — one source of truth for every app: titles,
  icons, window frames, dock/phone/terminal placement. Add an app here.
- `src/components/os/apps/registry.tsx` — pairs each app with its render component
- `src/components/os/` — the OS shell: boot, windows, dock, menu bar, phone layout
- `src/components/os/companion/` — the optional sprite companion engine (unmounted by default)
- `src/utils/sound.ts` — every interface sound, synthesized live
- `src/utils/print.ts` — the ledger typeset as a newspaper front page on canvas
- `src/app/opengraph-image.tsx` — the share card, generated from `site.ts`
- `src/app/api/` — guestbook wall + daily digest, visitor counter, presence, YouTube
  title resolver

## Good to know

- The walkman's YouTube iframe must never move in the DOM (re-parenting reloads it and
  kills playback). It lives once in a fixed shell whose position is synced to the
  window each frame. Don't refactor that.
- `overflow-x: clip` on html/body is deliberate; `hidden` there creates a phantom
  scroll container that eats wheel input.
- Adding an app means one entry in `apps/manifest.tsx` plus its render in
  `apps/registry.tsx`, then dropping its id into the dock/phone/terminal order arrays.
  The discovery-log tour counts apps automatically.
- Sprites face LEFT natively; the engine flips them when they move right.
- Terminal ASCII art must stay pure ASCII (Unicode block glyphs fall back to a
  non-monospace font and misalign).
- The build fetches the Substack feed and Google fonts (for the share card) at build
  time; offline builds fall back for the feed but the share-card route needs network.

MIT licensed. See [LICENSE](./LICENSE).
