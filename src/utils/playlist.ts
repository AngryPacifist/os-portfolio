import { site } from "@/config/site";

export const PLAYLIST_ID = site.playlistId;

export type Track = { id: string; title: string; artist: string };

const stripTopic = (s: string) => s.replace(/\s*-\s*Topic$/i, "").trim();

type JsonNode = Record<string, unknown>;

const dig = (node: unknown, ...path: (string | number)[]): unknown => {
    let cur = node;
    for (const key of path) {
        if (!cur || typeof cur !== "object") return undefined;
        cur = (cur as JsonNode)[key as string];
    }
    return cur;
};

/**
 * Walk a parsed YouTube data tree collecting playlist items plus any
 * continuation tokens. Handles both the current lockupViewModel markup and
 * the older playlistVideoRenderer one.
 */
const collect = (node: unknown, out: Track[], tokens: string[]) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
        for (const n of node) collect(n, out, tokens);
        return;
    }
    const rec = node as JsonNode;

    const cc = rec.continuationCommand as JsonNode | undefined;
    if (cc && typeof cc.token === "string") tokens.push(cc.token);

    const lockup = rec.lockupViewModel as JsonNode | undefined;
    if (lockup && typeof lockup.contentId === "string") {
        const type = lockup.contentType;
        if (typeof type !== "string" || type.includes("VIDEO")) {
            const meta = dig(lockup, "metadata", "lockupMetadataViewModel");
            const title = dig(meta, "title", "content");
            const artist = dig(
                meta, "metadata", "contentMetadataViewModel",
                "metadataRows", 0, "metadataParts", 0, "text", "content",
            );
            out.push({
                id: lockup.contentId,
                title: typeof title === "string" ? title : "",
                artist: stripTopic(typeof artist === "string" ? artist : ""),
            });
        }
        return;
    }

    const pvr = rec.playlistVideoRenderer as JsonNode | undefined;
    if (pvr && typeof pvr.videoId === "string") {
        const runsOf = (key: string) => {
            const field = pvr[key] as { runs?: { text?: string }[] } | undefined;
            return field?.runs?.[0]?.text ?? "";
        };
        if (pvr.isPlayable !== false) {
            out.push({
                id: pvr.videoId,
                title: runsOf("title"),
                artist: stripTopic(runsOf("shortBylineText")),
            });
        }
        return;
    }

    for (const v of Object.values(rec)) collect(v, out, tokens);
};

/**
 * Server-side fetch of the walkman playlist's tracks, revalidated hourly.
 * Scrapes ytInitialData off the playlist page, then follows continuation
 * tokens through the innertube browse endpoint so playlists past 100 tracks
 * come back whole. Fails soft: any error returns whatever was gathered so
 * far, or [] (the player then falls back to driving the playlist by ID).
 */
export async function fetchPlaylistTracks(): Promise<Track[]> {
    const tracks: Track[] = [];
    try {
        /* Deliberately uncached: the raw page is >2MB, over Next's per-item
           fetch-cache limit, which logs a warning on every attempt. The
           page-level ISR (revalidate 3600) already limits how often this
           runs in production. */
        const res = await fetch(`https://www.youtube.com/playlist?list=${PLAYLIST_ID}`, {
            headers: { "accept-language": "en" },
        });
        if (!res.ok) return [];
        const html = await res.text();
        const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
        if (!m) return [];

        let tokens: string[] = [];
        collect(JSON.parse(m[1]), tracks, tokens);

        const apiKey = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1];
        const clientVersion = html.match(/"INNERTUBE_CONTEXT_CLIENT_VERSION":"([^"]+)"/)?.[1]
            ?? html.match(/"clientVersion":"([\d.]+)"/)?.[1]
            ?? "2.20240701.00.00";

        /* 12 pages x 100 tracks is a generous ceiling for one playlist. */
        let pages = 0;
        while (tokens.length > 0 && pages < 12) {
            const token = tokens[0];
            tokens = [];
            const cont = await fetch(
                `https://www.youtube.com/youtubei/v1/browse${apiKey ? `?key=${apiKey}` : ""}`,
                {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({
                        context: { client: { clientName: "WEB", clientVersion } },
                        continuation: token,
                    }),
                },
            );
            if (!cont.ok) break;
            collect(await cont.json(), tracks, tokens);
            pages++;
        }
    } catch {
        /* keep whatever made it into tracks */
    }
    return tracks.filter((t) => t.id && t.title);
}
