"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";

/* Greets by the visitor's own clock; no geolocation, just local time. */
const greeting = () => {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return "good morning.";
    if (h >= 12 && h < 17) return "good afternoon.";
    if (h >= 17 && h < 22) return "good evening.";
    return "you're up late.";
};

type BootLine = { text: string; gold?: boolean };

const buildLines = (): BootLine[] => [
    { text: `${site.os} — booting` },
    { text: "loading ledger.app ........ ok" },
    { text: "loading about.txt ......... ok" },
    { text: greeting() },
    { text: "" },
    { text: site.bootQuote, gold: true },
    { text: site.bootAttribution, gold: true },
];

/**
 * Terminal-honest boot: the cursor blinks alone for a beat, then each line
 * types out character by character, with a held breath before the quote.
 */
const Boot = ({ onDone }: { onDone: () => void }) => {
    const [pos, setPos] = useState({ li: 0, ci: 0 });
    const [fading, setFading] = useState(false);
    const killed = useRef(false);
    const lines = useRef<BootLine[]>([]);
    if (lines.current.length === 0) lines.current = buildLines();

    const finish = () => {
        if (killed.current) return;
        killed.current = true;
        setFading(true);
        setTimeout(onDone, 700);
    };

    useEffect(() => {
        // Boot once per session; skip entirely for reduced motion
        let skip = false;
        try {
            skip = sessionStorage.getItem("os-booted") === "1";
            sessionStorage.setItem("os-booted", "1");
        } catch { /* private mode */ }
        if (skip || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            killed.current = true;
            onDone();
            return;
        }

        const L = lines.current;
        const timers: ReturnType<typeof setTimeout>[] = [];
        const wait = (ms: number, fn: () => void) => {
            timers.push(setTimeout(() => {
                if (!killed.current) fn();
            }, ms));
        };

        const step = (li: number, ci: number) => {
            if (li >= L.length) {
                wait(1050, finish);
                return;
            }
            if (ci >= L[li].text.length) {
                /* Breath between lines; a long one before the quote. */
                const beforeQuote = L[li + 1]?.gold && !L[li].gold;
                wait(beforeQuote ? 650 : 160, () => {
                    setPos({ li: li + 1, ci: 0 });
                    step(li + 1, 0);
                });
                return;
            }
            const ch = L[li].text[ci];
            wait(ch === "." ? 12 : L[li].gold ? 26 : 19, () => {
                setPos({ li, ci: ci + 1 });
                step(li, ci + 1);
            });
        };

        /* The cursor flickers alone before anything types. */
        wait(900, () => step(0, 0));

        return () => timers.forEach(clearTimeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const L = lines.current;
    const done = pos.li >= L.length;

    return (
        <div
            onClick={finish}
            className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-[#0C0B09] transition-opacity duration-700"
            style={{ opacity: fading ? 0 : 1 }}
        >
            <div className="min-w-[min(560px,84vw)] text-sm leading-[2.1] text-[#9B948A]">
                {L.slice(0, done ? L.length : pos.li + 1).map((l, i) => {
                    const current = !done && i === pos.li;
                    const text = current ? l.text.slice(0, pos.ci) : l.text;
                    return (
                        <div key={i} style={l.gold ? { color: "#D9A441" } : undefined}>
                            {text || (current ? "" : " ")}
                            {current && <span className="boot-cursor" />}
                        </div>
                    );
                })}
                {done && <span className="boot-cursor" />}
            </div>
            <div className="fixed bottom-7 left-1/2 -translate-x-1/2 text-[11px] tracking-[0.12em] text-[#6E685E]">
                CLICK TO SKIP
            </div>
        </div>
    );
};

export default Boot;
