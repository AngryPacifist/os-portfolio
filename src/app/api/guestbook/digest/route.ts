import { NextRequest, NextResponse } from "next/server";
import { site } from "@/config/site";

/**
 * Daily guestbook digest.
 *
 * A once-a-day cron mails ONE email summarizing the day's wall, instead of one
 * per post. This keeps the wall off the Formspree free tier (50/mo) that the
 * contact form shares, so contact mail is never crowded out by wall activity.
 *
 * Trigger: Vercel Cron (see vercel.json), set to fire about an hour before
 * midnight in site.timezone, summarizing the day still on the wall. The email
 * is the nudge to go look while a day's drawings are still up (the mail is text
 * only). Manual run: GET ?key=<admin key>, optionally &day=YYYY-MM-DD to send a
 * specific day. If the cron is delayed past midnight (rare), that run targets
 * the new day; pass ?day= to backfill.
 *
 * Auth: a cron call carries `Authorization: Bearer <CRON_SECRET>` (Vercel sets
 * this automatically when CRON_SECRET is configured); a manual call passes
 * ?key=<GUESTBOOK_ADMIN_KEY>. Without one of these it refuses, so nothing can
 * be triggered (and no mail spent) by a random request.
 *
 * Delivery: GUESTBOOK_DIGEST_FORMSPREE_ID if set (a separate project fully
 * isolates the wall from the hiring quota), else NEXT_PUBLIC_FORMSPREE_ID.
 *
 * Idempotent: the day is marked once mailed, so a cron retry or a manual run
 * after the cron won't double-send.
 */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

const DIGEST_FORMSPREE_ID =
    process.env.GUESTBOOK_DIGEST_FORMSPREE_ID ?? process.env.NEXT_PUBLIC_FORMSPREE_ID ?? "";

type Note = { name: string; note: string; ts: number; art?: string };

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

/** The current calendar day in the site's timezone, YYYY-MM-DD. */
const currentDay = (): string =>
    new Intl.DateTimeFormat("en-CA", { timeZone: site.timezone }).format(new Date());

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

const localTime = (ts: number) =>
    new Intl.DateTimeFormat("en-GB", {
        timeZone: site.timezone, hour: "2-digit", minute: "2-digit",
    }).format(new Date(ts));

const authorized = (req: NextRequest): boolean => {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && req.headers.get("authorization") === `Bearer ${cronSecret}`) return true;
    const adminKey = process.env.GUESTBOOK_ADMIN_KEY;
    const key = req.nextUrl.searchParams.get("key");
    return Boolean(adminKey && key && key === adminKey);
};

export async function GET(req: NextRequest) {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "wall not configured" }, { status: 503 });
    }
    if (!authorized(req)) {
        return NextResponse.json({ error: "nope" }, { status: 401 });
    }

    const override = req.nextUrl.searchParams.get("day");
    const day = override && DAY_RE.test(override) ? override : currentDay();
    try {
        /* Idempotency: bail if this day was already mailed. */
        const already = await redis(["GET", `gb:digest:${day}`]);
        if (already) {
            return NextResponse.json({ sent: false, reason: "already sent", day });
        }

        const raw = (await redis(["LRANGE", `gb:wall:${day}`, 0, 999])) as string[];
        const notes = raw.map((r) => JSON.parse(r) as Note).reverse(); // oldest first
        if (notes.length === 0) {
            /* Nothing to summarize; don't spend an email, don't mark the day
               (so a late backfill could still send if one ever posts). */
            return NextResponse.json({ sent: false, reason: "empty", day });
        }

        if (!DIGEST_FORMSPREE_ID) {
            return NextResponse.json({ sent: false, reason: "no formspree id", day, count: notes.length });
        }

        const lines = notes.map((n, i) => {
            const body = n.art ? (n.note ? `${n.note}  (+ painting)` : "(painting)") : n.note;
            return `${i + 1}. ${n.name} (${localTime(n.ts)}): ${body}`;
        });
        const message =
            `${notes.length} ${notes.length === 1 ? "note" : "notes"} on the wall, ${day}:\n\n`
            + lines.join("\n");

        const res = await fetch(`https://formspree.io/f/${DIGEST_FORMSPREE_ID}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
                name: "guestbook digest",
                _subject: `guestbook: ${notes.length} on ${day}`,
                message,
                formType: "guestbook-digest",
            }),
        });
        if (!res.ok) {
            return NextResponse.json({ error: "formspree rejected", day }, { status: 502 });
        }

        /* Mark sent (kept a week; the wall key itself is gone in 48h). */
        await redis(["SET", `gb:digest:${day}`, "1"]);
        await redis(["EXPIRE", `gb:digest:${day}`, 604_800]);

        return NextResponse.json({ sent: true, day, count: notes.length });
    } catch {
        return NextResponse.json({ error: "digest failed", day }, { status: 503 });
    }
}
