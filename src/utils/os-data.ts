/**
 * All site content lives here. Everything below is placeholder: swap it for
 * your own ledger entries, writing, projects, and links. The types and the
 * resolveWriting() helper are the machinery; only the data is yours to change.
 */

export type LedgerEntry = {
  id: string;
  date: string;
  entry: string;
  result: string;
  tone: "live" | "up";
  detail: {
    heading: string;
    bullets: string[];
    link?: { label: string; href: string };
  };
};

/* Ledger rows. Titles use colons, never em dashes. `tone: "live"` renders the
   result in the accent color; "up" renders it green. */
export const ledgerEntries: LedgerEntry[] = [
  {
    id: "flagship",
    date: "2026 →",
    entry: "Flagship: the product you are building now",
    result: "IN PROGRESS",
    tone: "live",
    detail: {
      heading: "Founder, Flagship",
      bullets: [
        "One line on what it is and who it is for",
        "One line on the interesting technical decision",
        "One line on traction or the current milestone",
      ],
      link: { label: "flagship.example.com", href: "https://example.com" },
    },
  },
  {
    id: "launch",
    date: "2025",
    entry: "A thing you shipped: short, concrete title",
    result: "SHIPPED",
    tone: "up",
    detail: {
      heading: "Builder, A Thing You Shipped",
      bullets: [
        "What it did and the stack it ran on",
        "A number that shows it worked",
      ],
      link: { label: "github.com/your-handle/thing", href: "https://github.com/your-handle" },
    },
  },
  {
    id: "role",
    date: "2024–25",
    entry: "A role you held: what you owned",
    result: "GREW 3X",
    tone: "up",
    detail: {
      heading: "Your Title, Company",
      bullets: [
        "The thing you were responsible for",
        "The outcome, with a number",
      ],
      link: { label: "company.example.com", href: "https://example.com" },
    },
  },
  {
    id: "writing",
    date: "2023 →",
    entry: "Writing: essays and deep dives",
    result: "40+ PIECES",
    tone: "up",
    detail: {
      heading: "Writer",
      bullets: [
        "What you write about and where it lives",
      ],
      link: { label: "Read the archive", href: "https://example.substack.com/archive" },
    },
  },
];

export type WritingEntry = {
  title: string;
  sub: string;
  note: string;
  year: string;
  href: string;
  /** Fallback description if the piece is absent from the RSS feed. */
  excerpt: string;
  /** Hand-picked pull-quote, verbatim from the piece. Overrides the feed excerpt. */
  quote?: string;
};

export const writingEntries: WritingEntry[] = [
  {
    title: "The First Essay",
    sub: "A subtitle that says what it argues",
    note: "featured",
    year: "2025",
    href: "https://example.substack.com/p/first-essay",
    excerpt: "A one or two sentence summary, used when the live feed has nothing.",
    quote: "A single sentence from the piece that earns being pulled out and shown on its own.",
  },
  {
    title: "On Building in Public",
    sub: "What six months of shipping taught me",
    note: "popular",
    year: "2025",
    href: "https://example.substack.com/p/building-in-public",
    excerpt: "The story behind the work, and what changed once it was out in the open.",
    quote: "The work is the argument. Everything else is a footnote.",
  },
  {
    title: "A Technical Deep Dive",
    sub: "The one where you go all the way down",
    note: "long read",
    year: "2024",
    href: "https://example.substack.com/p/deep-dive",
    excerpt: "A careful walk through a hard problem and the shape of its solution.",
    quote: "The interesting part was never the answer. It was learning which question to ask.",
  },
];

const normTitle = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export type ResolvedWriting = WritingEntry & { isQuote: boolean };

/** Merge order: hand-picked quote > live feed excerpt > hardcoded fallback. */
export function resolveWriting(feed: { title: string; link: string; excerpt: string }[]): ResolvedWriting[] {
  return writingEntries.map((e) => {
    const match = feed.find(
      (i) => normTitle(i.title).startsWith(normTitle(e.title)) || normTitle(e.title).startsWith(normTitle(i.title)),
    );
    return {
      ...e,
      href: e.href.endsWith("/archive") && match ? match.link : e.href,
      excerpt: e.quote ?? match?.excerpt ?? e.excerpt,
      isQuote: Boolean(e.quote),
    };
  });
}

export type TrashItem = { name: string; note: string };

/** The bin's contents. Make these real: things you actually threw away while
    building your version. The bin refuses to empty on principle. */
export const trashItems: TrashItem[] = [
  {
    name: "first-draft.tsx",
    note: "the first version of the home page. one long scroll, no windows. replaced by this OS.",
  },
  {
    name: "old-logo.svg",
    note: "the logo that did not survive the second look.",
  },
  {
    name: "notes.txt",
    note: "a scratchpad of ideas that did not make the cut. kept, because the machine keeps its history.",
  },
];

export type Project = {
  name: string;
  desc: string;
  tech: string[];
  href: string;
};

export const projects: Project[] = [
  { name: "Project One", desc: "A short line on what it does and why it exists", tech: ["Next.js", "TypeScript"], href: "https://github.com/your-handle" },
  { name: "Project Two", desc: "Another build, another one-liner", tech: ["React", "Node"], href: "https://github.com/your-handle" },
  { name: "Project Three", desc: "A tool, a toy, or an experiment", tech: ["Canvas", "WebAudio"], href: "https://github.com/your-handle" },
  { name: "Project Four", desc: "The one you are quietly proud of", tech: ["Python"], href: "https://github.com/your-handle" },
];

export type HireTrack = {
  title: string;
  desc: string;
  items: string[];
};

export const hireTracks: HireTrack[] = [
  {
    title: "What I Do",
    desc: "The work you want more of.",
    items: [
      "A capability, stated plainly",
      "Another capability",
      "A third",
      "A fourth",
    ],
  },
  {
    title: "How I Work",
    desc: "The way you like to build.",
    items: [
      "Something true about your process",
      "Something about the stack you reach for",
      "Something about what clients or teams get",
    ],
  },
];

export const toolsLine =
  "Figma · VS Code · Notion · Slack · GitHub · Linear · Vercel";

export const affiliations = [
  { name: "A Community", role: "Member & contributor", href: "https://example.com" },
  { name: "Another Group", role: "Alumni", href: "https://example.com" },
];

export const socials = [
  { label: "email", value: "you@example.com", href: "mailto:you@example.com" },
  { label: "x", value: "@your_handle", href: "https://x.com/your_handle" },
  { label: "github", value: "your-handle", href: "https://github.com/your-handle" },
  { label: "substack", value: "yourname", href: "https://example.substack.com" },
  { label: "linkedin", value: "yourname", href: "https://www.linkedin.com/in/yourname/" },
];
