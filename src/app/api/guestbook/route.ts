import { NextRequest, NextResponse } from "next/server";
import { site } from "@/config/site";

/**
 * Auto-posting guestbook wall.
 *
 * Storage: Upstash Redis over REST (no SDK dependency). Configure two env vars,
 * available free via Vercel Marketplace → Upstash:
 *   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
 * Optional: GUESTBOOK_ADMIN_KEY enables GET ?archive=<key> for the full history.
 *
 * Behavior: notes post instantly to today's wall (keyed by Nigerian time, so the
 * public wall resets at midnight) and are kept forever in an archive list. No
 * email per post; a daily cron (see ./digest) mails one summary of the day, so
 * the wall never touches the Formspree free tier the contact form shares.
 * Abuse guards: one note + one painting per IP per day (GUESTBOOK_RL_MAX),
 * length caps, plain text only.
 */

// Accepts both naming schemes: direct Upstash (UPSTASH_*) and the names the
// Vercel Marketplace integration injects (KV_REST_API_*).
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

type Note = { name: string; note: string; ts: number; art?: string };

/** paint.app pieces travel as small PNG data URLs. */
const ART_PREFIX = "data:image/png;base64,";
const ART_MAX = 100_000;
const validArt = (v: string) =>
    v.startsWith(ART_PREFIX)
    && v.length <= ART_MAX
    && /^[A-Za-z0-9+/=]+$/.test(v.slice(ART_PREFIX.length));

async function redis(command: (string | number)[]): Promise<unknown> {
    const res = await fetch(REDIS_URL as string, {
        method: "POST",
        headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(command),
        cache: "no-store",
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
    return (await res.json()).result;
}

/* Calendar day in the site's timezone (YYYY-MM-DD). Everything dated — the wall
   key and the per-IP limits — rolls over at that zone's midnight. */
const today = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: site.timezone }).format(new Date());
const todayKey = () => `gb:wall:${today()}`;

const CONTROL_CHARS = new RegExp("[\\u0000-\\u001F\\u007F]", "g");

const clean = (s: unknown, max: number) =>
    String(s ?? "")
        .replace(CONTROL_CHARS, " ")
        .trim()
        .slice(0, max);

export async function GET(req: NextRequest) {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "wall not configured" }, { status: 503 });
    }
    try {
        const archiveKey = req.nextUrl.searchParams.get("archive");
        if (archiveKey) {
            if (!process.env.GUESTBOOK_ADMIN_KEY || archiveKey !== process.env.GUESTBOOK_ADMIN_KEY) {
                return NextResponse.json({ error: "nope" }, { status: 403 });
            }
            const raw = (await redis(["LRANGE", "gb:archive", 0, 999])) as string[];
            return NextResponse.json({ notes: raw.map((r) => JSON.parse(r) as Note) });
        }
        const raw = (await redis(["LRANGE", todayKey(), 0, 99])) as string[];
        return NextResponse.json({ notes: raw.map((r) => JSON.parse(r) as Note) });
    } catch {
        return NextResponse.json({ error: "wall unreachable" }, { status: 503 });
    }
}

export async function POST(req: NextRequest) {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "wall not configured" }, { status: 503 });
    }
    let body: unknown;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "bad request" }, { status: 400 });
    }
    const { name: rawName, note: rawNote, art: rawArt } =
        (body ?? {}) as { name?: unknown; note?: unknown; art?: unknown };
    const name = clean(rawName, 32);
    const note = clean(rawNote, 240);
    let art: string | undefined;
    if (rawArt !== undefined) {
        if (typeof rawArt !== "string" || !validArt(rawArt)) {
            return NextResponse.json({ error: "bad art" }, { status: 400 });
        }
        art = rawArt;
    }
    /* A painting can hang without a caption; plain notes still need words. */
    if (name.length < 2 || (note.length < 2 && !art)) {
        return NextResponse.json({ error: "name and note are both required" }, { status: 400 });
    }

    try {
        /* Per-IP daily limit, one bucket per kind: a visitor gets one note and
           one painting on each day's wall. IP is the only "who" a server has
           without logins — it stops casual repeat abuse, not a rotating VPN.
           Local dev skips it so testing never burns the shared localhost
           bucket. Configurable via GUESTBOOK_RL_MAX (default 1). */
        if (process.env.NODE_ENV !== "development") {
            const max = Math.max(1, Number(process.env.GUESTBOOK_RL_MAX ?? 1) || 1);
            const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "anon";
            const kind = art ? "art" : "note";
            const rlKey = `gb:rl:${kind}:${ip}:${today()}`;
            const count = (await redis(["INCR", rlKey])) as number;
            if (count === 1) await redis(["EXPIRE", rlKey, 172_800]);
            if (count > max) {
                return NextResponse.json(
                    { error: art ? "one painting per day. come back tomorrow." : "one note per day. come back tomorrow." },
                    { status: 429 },
                );
            }
        }

        const entry: Note = art ? { name, note, ts: Date.now(), art } : { name, note, ts: Date.now() };
        const json = JSON.stringify(entry);
        await redis(["LPUSH", todayKey(), json]);
        await redis(["EXPIRE", todayKey(), 172_800]);
        await redis(["LPUSH", "gb:archive", json]);

        /* No email per post: that would burn the Formspree free tier (50/mo)
           the contact form shares, blocking hiring mail. A once-a-day cron hits
           /api/guestbook/digest and mails one summary of the day instead. */

        return NextResponse.json({ note: entry }, { status: 201 });
    } catch {
        return NextResponse.json({ error: "wall unreachable" }, { status: 503 });
    }
}
