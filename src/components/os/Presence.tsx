"use client";

import { useEffect, useState } from "react";
import { award } from "@/utils/found";

/**
 * "N others on the desk": a 30s heartbeat against /api/presence. The loop is
 * a module singleton so the desktop and phone mounts share one session and
 * one timer; the chip renders nothing until someone else is actually here.
 */

let started = false;
let current = 0;
const subs = new Set<(n: number) => void>();

const sid = () => {
    try {
        let v = sessionStorage.getItem("os-sid");
        if (!v) {
            v = crypto.randomUUID();
            sessionStorage.setItem("os-sid", v);
        }
        return v;
    } catch {
        return `anon-${Math.random().toString(36).slice(2, 12)}`;
    }
};

async function beat() {
    try {
        const r = await fetch("/api/presence", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: sid() }),
        });
        if (!r.ok) return;
        const { count } = (await r.json()) as { count?: number };
        current = Number(count) || 0;
        if (current >= 2) award("company");
        subs.forEach((f) => f(current));
    } catch {
        /* offline; chip just stays hidden */
    }
}

function ensureLoop() {
    if (started) return;
    started = true;
    beat();
    setInterval(beat, 30_000);
    /* Background tabs throttle timers and age out of the window; beat again
       the moment the visitor comes back. */
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") beat();
    });
}

const Presence = () => {
    const [count, setCount] = useState(0);

    useEffect(() => {
        ensureLoop();
        setCount(current);
        const f = (n: number) => setCount(n);
        subs.add(f);
        return () => {
            subs.delete(f);
        };
    }, []);

    if (count < 2) return null;
    const others = count - 1;
    return (
        <span
            className="flex items-center gap-1.5 whitespace-nowrap text-[11px]"
            style={{ color: "var(--dim)" }}
            title="live right now, not a total"
        >
            <span aria-hidden className="h-[6px] w-[6px] flex-none rounded-full" style={{ background: "var(--up)" }} />
            {others} {others === 1 ? "other" : "others"} on the desk
        </span>
    );
};

export default Presence;
