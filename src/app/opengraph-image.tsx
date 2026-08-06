import { ImageResponse } from "next/og";
import { site } from "@/config/site";

/* The share card is the ledger masthead, rendered to PNG by Next at
   /opengraph-image and auto-wired into the page metadata. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${site.brand}: ${site.tagline.toLowerCase().replace(/\.$/, "")}`;

const INK = "#14213D";
const DIM = "#5B6478";
const STAMP = "#C1272D";

const OVER_LEFT = site.established;
const OVER_RIGHT = site.volume;
const TAGLINE = site.tagline;
const STATS = site.ogStats;
const STAMP_TEXT = "VERIFIED PAID";

async function loadGoogleFont(family: string, weight: number, text: string) {
    const css = await (
        await fetch(
            `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
        )
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) throw new Error(`font not resolved for ${family}`);
    return (await fetch(url)).arrayBuffer();
}

export default async function OpenGraphImage() {
    const displayText = `${site.brand}${STATS.map((s) => s.value).join("")}+~$%k024368`;
    const monoText = [OVER_LEFT, OVER_RIGHT, TAGLINE, STAMP_TEXT, ...STATS.map((s) => s.label)].join("");
    const [inter, mono] = await Promise.all([
        loadGoogleFont("Inter", 800, displayText),
        loadGoogleFont("JetBrains Mono", 500, monoText),
    ]);

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    background: "#E3DFD2",
                    padding: 40,
                    fontFamily: "Mono",
                }}
            >
                <div
                    style={{
                        flex: 1,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        background: "#F7F4EC",
                        border: "2px solid rgba(20,33,61,0.25)",
                        borderRadius: 18,
                        padding: "48px 60px 44px",
                        position: "relative",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 20,
                            letterSpacing: 4,
                            color: DIM,
                        }}
                    >
                        <span>{OVER_LEFT}</span>
                        <span>{OVER_RIGHT}</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <div
                            style={{
                                fontFamily: "Inter",
                                fontSize: 168,
                                fontWeight: 800,
                                color: INK,
                                letterSpacing: -8,
                                lineHeight: 0.95,
                            }}
                        >
                            {site.brand}
                        </div>
                        <div style={{ fontSize: 26, color: "#3C4763", marginTop: 14 }}>
                            {TAGLINE}
                        </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ height: 4, background: INK, marginBottom: 26 }} />
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                            {STATS.map((s) => (
                                <div key={s.label} style={{ display: "flex", flexDirection: "column" }}>
                                    <span style={{ fontFamily: "Inter", fontSize: 42, fontWeight: 800, color: INK }}>
                                        {s.value}
                                    </span>
                                    <span style={{ fontSize: 17, color: DIM, marginTop: 4 }}>{s.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div
                        style={{
                            position: "absolute",
                            top: 100,
                            right: 60,
                            transform: "rotate(-7deg)",
                            border: `4px solid ${STAMP}`,
                            borderRadius: 8,
                            color: STAMP,
                            fontSize: 24,
                            fontWeight: 500,
                            letterSpacing: 3,
                            padding: "10px 18px",
                        }}
                    >
                        {STAMP_TEXT}
                    </div>
                </div>
            </div>
        ),
        {
            ...size,
            fonts: [
                { name: "Inter", data: inter, weight: 800 },
                { name: "Mono", data: mono, weight: 500 },
            ],
        },
    );
}
