import { site } from "@/config/site";

export type FeedItem = { title: string; link: string; excerpt: string };

const decode = (s: string) =>
    s
        .replace(/&#8217;|&rsquo;|&#8216;/g, "'")
        .replace(/&#8220;|&#8221;|&quot;/g, '"')
        .replace(/&#8212;|&mdash;/g, ", ")
        .replace(/&#8211;|&ndash;/g, "-")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");

/**
 * Server-side fetch of the Substack RSS feed, revalidated hourly. Supplies the
 * default excerpt and the canonical post link for each piece in writing.app;
 * hand-picked quotes in os-data override the excerpt wherever provided.
 * Fails soft: any error returns [] and the hardcoded fallbacks take over.
 */
export async function fetchSubstackFeed(): Promise<FeedItem[]> {
    try {
        const res = await fetch(`${site.substackUrl}/feed`, {
            next: { revalidate: 3600 },
        });
        if (!res.ok) return [];
        const xml = await res.text();
        return xml
            .split("<item>")
            .slice(1)
            .map((raw) => {
                const pick = (re: RegExp) => raw.match(re)?.[1] ?? "";
                const title = decode(pick(/<title><!\[CDATA\[([\s\S]*?)\]\]>/)).trim();
                const link = pick(/<link>([\s\S]*?)<\/link>/).trim();
                const html = pick(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]>/);
                const text = decode(
                    html.replace(/<pre[\s\S]*?<\/pre>/g, " ").replace(/<[^>]+>/g, " "),
                )
                    .replace(/\s+/g, " ")
                    .trim();
                const excerpt = text.length > 340 ? `${text.slice(0, 340).trimEnd()}…` : text;
                return { title, link, excerpt };
            })
            .filter((i) => i.title && i.link);
    } catch {
        return [];
    }
}
