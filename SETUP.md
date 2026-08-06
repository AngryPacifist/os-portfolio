# Make it yours

Everything below is placeholder. Work through these in order and the whole OS updates.

## 1. Identity — `src/config/site.ts`

One file drives the boot screen, ledger masthead, share card, print edition, page
metadata, terminal, and menu bar. Set:

- `name`, `brand` (the wordmark, keep it short), `os` (the OS chrome name)
- `handle` (also your GitHub username), `tagline`, `roleLine`, `blurb`
- `established`, `volume`, `base` (the newspaper dateline)
- `domain`, `url`
- `bootQuote` + `bootAttribution`
- `metaTitle`, `metaDescription`
- `ogStats` — the four figures on the share card
- `substackUrl`, `playlistId` (a YouTube playlist, unlisted is fine), `playlistName`
- `timezone` — an IANA zone (e.g. `America/New_York`). Drives the guestbook's daily
  rollover. If you change it, update the cron time in `vercel.json` (see DEPLOY.md).

## 2. Content — `src/utils/os-data.ts`

The types and helpers are the machinery; only the data is yours:

- `ledgerEntries` — the receipts table. `tone: "live"` shows the result in the accent
  color, `"up"` in green. Titles use colons, not dashes.
- `writingEntries` — a curated list. A hand-picked `quote` overrides the live feed
  excerpt; otherwise the Substack RSS fills it in, with the hardcoded `excerpt` as a
  final fallback.
- `projects`, `hireTracks`, `toolsLine`, `affiliations`, `socials`
- `trashItems` — the bin's contents. Make these real things you threw away building it.

## 3. About and terminal prose

- `src/components/os/apps/AboutApp.tsx` — your bio.
- `src/components/os/apps/TerminalApp.tsx` — `whoami`, `whois`, `about.txt`, the `.secret`
  hidden file (revealed by `ls -la`), and the neofetch block. Keep the neofetch ASCII
  aligned and pure ASCII.

## 4. Products — `src/components/os/apps/ProductApps.tsx`

Four example product windows (Aurora, Beacon, Cobalt, Drift). Each keeps its own
branding inside the window. Rewrite them, or delete the ones you don't need. To remove
one, delete its component here, its `RENDER` entry in `apps/registry.tsx`, and its entry
in `apps/manifest.tsx` (the `APP_META` record, the `AppId` type, and the `DOCK_GROUPS` /
`PHONE_ORDER` / `TERMINAL_ORDER` arrays). The discovery-log tour count updates itself.

## 5. Images — `public/assets/`

Swap `avatar.png` (used in about, the dock, the screensaver, and the print edition) and
`favicon.png`. Keep them small.

## 6. The desk companion (optional)

Off by default. `src/components/os/companion/sprites.ts` holds one simple example creature and
documents the grid format (palette-keyed rows, "." is transparent, sprites face left).
Draw your own, then uncomment `<DeskCats />` in `Desktop.tsx` and `<PhoneCat />` in
`Phone.tsx`. If you add companion interactions, add matching entries to
`src/utils/found.ts` so they show up in the discovery log.

## 7. Backend features (optional)

The guestbook wall, visitor counter, live presence, and contact form need env vars. They
stay hidden without them. See [DEPLOY.md](./DEPLOY.md).

## Verify

```bash
npx tsc --noEmit    # types
npm run build       # full build (needs network for fonts + feed)
```
