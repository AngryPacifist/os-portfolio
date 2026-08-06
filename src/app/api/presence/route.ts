import { NextRequest, NextResponse } from "next/server";

/**
 * Live presence behind the menu bar's "others here" chip. Heartbeats land in
 * a sorted set scored by timestamp; anyone with a beat inside the window
 * counts as on the desk right now. Real sessions only, never seeded. Same
 * Upstash-over-REST setup as the guestbook; absent env vars just hide the
 * chip client-side.
 */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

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

const WINDOW_MS = 90_000;

export async function POST(req: NextRequest) {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "not configured" }, { status: 503 });
    }
    let body: unknown;
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: "bad request" }, { status: 400 });
    }
    const { id: rawId } = (body ?? {}) as { id?: unknown };
    const id = String(rawId ?? "");
    if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) {
        return NextResponse.json({ error: "bad request" }, { status: 400 });
    }
    try {
        const now = Date.now();
        await redis(["ZADD", "presence", now, id]);
        await redis(["ZREMRANGEBYSCORE", "presence", 0, now - WINDOW_MS]);
        const count = (await redis(["ZCARD", "presence"])) as number;
        return NextResponse.json({ count });
    } catch {
        return NextResponse.json({ error: "unreachable" }, { status: 503 });
    }
}
