import { NextResponse } from "next/server";

/**
 * Visitor counter behind the desk's VISITOR Nº stamp. Same Upstash-over-REST
 * setup as the guestbook; absent env vars just hide the stamp client-side.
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

export async function GET() {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "not configured" }, { status: 503 });
    }
    try {
        const count = Number((await redis(["GET", "visits:total"])) ?? 0);
        return NextResponse.json({ count });
    } catch {
        return NextResponse.json({ error: "unreachable" }, { status: 503 });
    }
}

export async function POST() {
    if (!REDIS_URL || !REDIS_TOKEN) {
        return NextResponse.json({ error: "not configured" }, { status: 503 });
    }
    try {
        const count = (await redis(["INCR", "visits:total"])) as number;
        return NextResponse.json({ count });
    } catch {
        return NextResponse.json({ error: "unreachable" }, { status: 503 });
    }
}
