/**
 * The print edition: renders the ledger as a newspaper front page on canvas
 * and downloads it as a PNG. Text layout (wrapping, column flow, and the
 * variable-width flow around the portrait) is done with pretext, which
 * measures and breaks lines in pure arithmetic — the whole page is laid out
 * before a single pixel is drawn, so the canvas is sized to exactly fit.
 *
 * Runs client-side only (canvas + Intl.Segmenter); imported dynamically.
 */
import { ledgerEntries, type LedgerEntry } from "@/utils/os-data";
import { award } from "@/utils/found";
import { site } from "@/config/site";

const PAPER = "#F5F1E6";
const INK = "#14213D";
const DIM = "#5B6478";
const RED = "#C1272D";
const GREEN = "#1D6A4E";
const HAIR = "rgba(20, 33, 61, 0.28)";

const W = 1240;          // logical page width; rendered at 2x
const M = 72;            // page margin
const CONTENT_W = W - M * 2;
const COL_GAP = 44;
const COL_W = (CONTENT_W - COL_GAP) / 2;
const AVATAR = 172;      // portrait square in the lead story
const AVATAR_GUTTER = 30;

type Pretext = typeof import("@chenglou/pretext");

const cssFamily = (name: string, fallback: string) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
};

const loadImage = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });

export async function printLedger(): Promise<boolean> {
    try {
        const pt: Pretext = await import("@chenglou/pretext");
        const inter = cssFamily("--font-inter", "Inter, sans-serif");
        const mono = cssFamily("--font-mono", "monospace");

        const F = {
            mast: `800 88px ${inter}`,
            folio: `400 15px ${mono}`,
            dek: `400 16px ${mono}`,
            kick: `700 15px ${mono}`,
            head: `800 42px ${inter}`,
            byline: `400 14px ${mono}`,
            body: `400 19px ${inter}`,
            meta: `400 14px ${mono}`,
            metaResult: `700 14px ${mono}`,
            title: `700 22px ${inter}`,
            bullet: `400 16.5px ${inter}`,
            caption: `400 10.5px ${mono}`,
            stamp: `700 22px ${mono}`,
            foot: `400 13px ${mono}`,
        };

        await document.fonts.ready;
        await Promise.all([
            `800 16px ${inter}`, `700 16px ${inter}`, `400 16px ${inter}`,
            `700 16px ${mono}`, `400 16px ${mono}`,
        ].map((f) => document.fonts.load(f).catch(() => [])));

        const avatar = await loadImage("/assets/avatar.png");

        /* Scratch context: all measurement, both passes, no drawing. */
        const scratch = document.createElement("canvas").getContext("2d");
        if (!scratch) return false;
        const textW = (text: string, font: string) => {
            scratch.font = font;
            return scratch.measureText(text).width;
        };

        /* Flow a paragraph line by line; while y is above `cut.until` the
           lines are narrowed to `cut.width` (text wrapping the portrait).
           Draws when ctx is present; either way returns the y after the
           last line. This dual pass is the pretext trick: the measure run
           costs arithmetic only. */
        const flow = (
            ctx: CanvasRenderingContext2D | null,
            text: string, font: string, color: string,
            x: number, y: number, lineH: number, fullW: number,
            cut?: { until: number; width: number },
        ): number => {
            const prepared = pt.prepareWithSegments(text, font);
            let cursor = { segmentIndex: 0, graphemeIndex: 0 };
            for (;;) {
                const width = cut && y < cut.until ? cut.width : fullW;
                const range = pt.layoutNextLineRange(prepared, cursor, width);
                if (range === null) break;
                if (ctx) {
                    const line = pt.materializeLineRange(prepared, range);
                    ctx.font = font;
                    ctx.fillStyle = color;
                    ctx.fillText(line.text, x, y);
                }
                cursor = range.end;
                y += lineH;
            }
            return y;
        };

        const lead = ledgerEntries[0];
        const rest = ledgerEntries.slice(1);

        /* Column entries are pre-measured so the two columns can be split
           evenly and the page cut to size. */
        const entryHeights = rest.map((e) => {
            const t = pt.layout(pt.prepare(e.entry, F.title), COL_W, 29);
            const b = pt.layout(pt.prepare(e.detail.bullets[0], F.bullet), COL_W, 23);
            return 20 + 8 + t.height + 8 + b.height + 24;
        });
        /* Split where the two columns land closest to even. */
        const colH = (list: number[]) => list.reduce((a, b) => a + b, 0);
        let split = 1;
        let bestGap = Infinity;
        for (let i = 1; i < rest.length; i++) {
            const gap = Math.abs(colH(entryHeights.slice(0, i)) - colH(entryHeights.slice(i)));
            if (gap < bestGap) { bestGap = gap; split = i; }
        }

        const drawEntry = (ctx: CanvasRenderingContext2D | null, e: LedgerEntry, x: number, y: number): number => {
            const top = y;
            if (ctx) {
                ctx.font = F.meta;
                ctx.fillStyle = DIM;
                ctx.fillText(e.date.toUpperCase(), x, y);
                ctx.font = F.metaResult;
                ctx.fillStyle = e.tone === "live" ? RED : GREEN;
                ctx.fillText(e.result, x + COL_W - textW(e.result, F.metaResult), y);
            }
            y += 20 + 8;
            y = flow(ctx, e.entry, F.title, INK, x, y, 29, COL_W);
            y += 8;
            y = flow(ctx, e.detail.bullets[0], F.bullet, DIM, x, y, 23, COL_W);
            y += 24;
            if (ctx) {
                ctx.strokeStyle = HAIR;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x, y - 13);
                ctx.lineTo(x + COL_W, y - 13);
                ctx.stroke();
            }
            return top + 20 + 8
                + pt.layout(pt.prepare(e.entry, F.title), COL_W, 29).height + 8
                + pt.layout(pt.prepare(e.detail.bullets[0], F.bullet), COL_W, 23).height + 24;
        };

        /* One code path for both passes: measure with ctx=null to learn the
           page height, then draw for real. */
        const render = (ctx: CanvasRenderingContext2D | null): number => {
            if (ctx) {
                ctx.textBaseline = "top";
                ctx.fillStyle = PAPER;
                ctx.fillRect(0, 0, W, 100000);
            }
            let y = M;

            /* Masthead. */
            const rule = (yy: number, thick: number) => {
                if (!ctx) return;
                ctx.fillStyle = INK;
                ctx.fillRect(M, yy, CONTENT_W, thick);
            };
            rule(y, 3);
            rule(y + 6, 1);
            y += 24;
            const mastText = `THE ${site.brand} LEDGER`;
            if (ctx) {
                ctx.font = F.mast;
                ctx.fillStyle = INK;
                ctx.fillText(mastText, (W - textW(mastText, F.mast)) / 2, y);
            }
            y += 88 + 18;
            rule(y, 1);
            y += 10;
            if (ctx) {
                ctx.font = F.folio;
                ctx.fillStyle = DIM;
                ctx.fillText(site.established, M, y);
                const vol = site.volume;
                ctx.fillText(vol, W - M - textW(vol, F.folio), y);
            }
            y += 26;
            if (ctx) {
                const dek = site.tagline.toLowerCase().replace(/\.$/, "");
                ctx.font = F.dek;
                ctx.fillStyle = DIM;
                ctx.fillText(dek, (W - textW(dek, F.dek)) / 2, y);
            }
            y += 26;
            rule(y, 3);
            y += 30;

            /* Lead story, with the portrait set into the text. */
            const leadTop = y;
            const captionLines = [site.name.toUpperCase(), "FOUNDER"];
            const avatarBottom = leadTop + AVATAR + 12 + captionLines.length * 15;
            const cut = { until: avatarBottom, width: CONTENT_W - AVATAR - AVATAR_GUTTER };
            if (ctx) {
                if (avatar) {
                    ctx.drawImage(avatar, W - M - AVATAR, leadTop, AVATAR, AVATAR);
                }
                ctx.strokeStyle = INK;
                ctx.lineWidth = 2;
                ctx.strokeRect(W - M - AVATAR, leadTop, AVATAR, AVATAR);
                ctx.font = F.caption;
                ctx.fillStyle = DIM;
                captionLines.forEach((line, i) => {
                    const lw = textW(line, F.caption);
                    ctx.fillText(line, W - M - AVATAR + (AVATAR - lw) / 2, leadTop + AVATAR + 12 + i * 15);
                });
            }
            if (ctx) {
                ctx.font = F.kick;
                ctx.fillStyle = RED;
                ctx.fillText(`${lead.date.toUpperCase()} · ${lead.result}`, M, y);
            }
            y += 15 + 14;
            y = flow(ctx, lead.entry, F.head, INK, M, y, 50, CONTENT_W, cut);
            y += 8;
            if (ctx) {
                ctx.font = F.byline;
                ctx.fillStyle = DIM;
                ctx.fillText(lead.detail.heading, M, y);
            }
            y += 14 + 16;
            const leadBody = lead.detail.bullets.join(". ") + ".";
            y = flow(ctx, leadBody, F.body, INK, M, y, 28, CONTENT_W, cut);
            y = Math.max(y, avatarBottom);
            y += 26;
            rule(y, 1);
            y += 30;

            /* The ledger, two balanced columns. */
            let y1 = y;
            let y2 = y;
            rest.forEach((e, i) => {
                if (i < split) y1 = drawEntry(ctx, e, M, y1);
                else y2 = drawEntry(ctx, e, M + COL_W + COL_GAP, y2);
            });
            if (ctx) {
                ctx.strokeStyle = HAIR;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(M + COL_W + COL_GAP / 2, y - 8);
                ctx.lineTo(M + COL_W + COL_GAP / 2, Math.max(y1, y2) - 24);
                ctx.stroke();
            }
            y = Math.max(y1, y2) + 8;

            /* Footer, with the stamp straddling the rule where no column
               can ever collide with it. */
            y += 26;
            rule(y, 1);
            if (ctx) {
                const st = "VERIFIED PAID";
                const stw = textW(st, F.stamp) + 44;
                ctx.save();
                ctx.translate(W - M - stw + 10, y - 26);
                ctx.rotate((-7 * Math.PI) / 180);
                ctx.strokeStyle = RED;
                ctx.lineWidth = 3;
                ctx.globalAlpha = 0.85;
                ctx.strokeRect(0, 0, stw, 52);
                ctx.font = F.stamp;
                ctx.fillStyle = RED;
                ctx.fillText(st, 22, 15);
                ctx.restore();
            }
            y += 14;
            if (ctx) {
                const pressed = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
                ctx.font = F.foot;
                ctx.fillStyle = DIM;
                ctx.fillText(`${site.domain} · pressed ${pressed}`, M, y);
            }
            y += 13 + M / 2 + 14;
            return y;
        };

        const H = Math.ceil(render(null) / 2) * 2;

        const cv = document.createElement("canvas");
        cv.width = W * 2;
        cv.height = H * 2;
        const ctx = cv.getContext("2d");
        if (!ctx) return false;
        ctx.scale(2, 2);
        render(ctx);

        await new Promise<void>((resolve, reject) => {
            cv.toBlob((blob) => {
                if (!blob) { reject(new Error("no blob")); return; }
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `the-${site.brand.toLowerCase()}-ledger.png`;
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                resolve();
            }, "image/png");
        });

        award("print");
        return true;
    } catch {
        return false;
    }
}
