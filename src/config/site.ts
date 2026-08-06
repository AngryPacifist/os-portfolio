/**
 * Site config: the atomic identity and service values that appear across the
 * OS. Change these in one place. Longer prose (the about text, terminal
 * easter eggs, and the ledger/writing/projects content) lives as content in
 * src/utils/os-data.ts and the app components, not here.
 *
 * Forking this? This file plus os-data.ts and the assets in public/ are almost
 * everything you need to make it yours. Everything below is placeholder.
 */
export const site = {
    /* Identity */
    name: "Sam Rivera",
    /** The wordmark on the masthead, dock watermark, boot, OG card. Keep it short. */
    brand: "NOVA",
    /** The OS chrome name (menu bar, boot, phone status bar). */
    os: "NOVA OS",
    /** General handle; also the GitHub username used in links. */
    handle: "your-handle",
    tagline: "A portfolio built as a small operating system.",
    /** about.txt role line. */
    roleLine: "Builder · Designer · Writer",
    /** Phone home-screen one-liner. */
    blurb: "Builder, designer, writer.",

    /* Masthead / dateline */
    established: "EST. 2024 · REMOTE",
    volume: "VOL. I · 2026",
    /** contact.app "base" line. */
    base: "Remote",

    /* Domain */
    domain: "example.com",
    url: "https://example.com",

    /* Boot */
    bootQuote: '"The best way to predict the future is to invent it."',
    bootAttribution: "- Alan Kay",

    /* Metadata */
    metaTitle: "NOVA | Builder · Designer · Writer",
    metaDescription:
        "A personal portfolio built as a small operating system: a boot screen, draggable windows, a dock, a terminal, and a ledger of work.",

    /** The four figures on the share card (opengraph-image + print stamp area). */
    ogStats: [
        { value: "12", label: "projects shipped" },
        { value: "3 yrs", label: "building" },
        { value: "40+", label: "essays written" },
        { value: "100%", label: "made from scratch" },
    ],

    /* Services */
    substackUrl: "https://example.substack.com",
    /** YouTube playlist for walkman.app (unlisted is fine). Replace with your
        own; without a valid id the walkman just shows nothing to play. */
    playlistId: "REPLACE_WITH_YOUR_YOUTUBE_PLAYLIST_ID",
    playlistName: "On Repeat",

    /** IANA zone for the guestbook wall's daily rollover and digest. If you
        change this, update the cron time in vercel.json to match (it fires an
        hour before midnight in this zone). */
    timezone: "UTC",
} as const;
