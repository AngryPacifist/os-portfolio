import { NextRequest, NextResponse } from "next/server";

/**
 * Resolves a YouTube video id to its title and channel via oEmbed (no API
 * key), for the guestbook's song chips. Responses cache for a day.
 */
export async function GET(req: NextRequest) {
    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return NextResponse.json({ error: "bad id" }, { status: 400 });
    }
    try {
        const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
        const res = await fetch(`https://www.youtube.com/oembed?url=${watch}&format=json`, {
            next: { revalidate: 86_400 },
        });
        if (!res.ok) return NextResponse.json({ error: "not found" }, { status: 404 });
        const data = (await res.json()) as { title?: string; author_name?: string };
        return NextResponse.json({
            title: data.title ?? null,
            author: (data.author_name ?? "").replace(/\s*-\s*Topic$/i, ""),
        });
    } catch {
        return NextResponse.json({ error: "unreachable" }, { status: 503 });
    }
}
