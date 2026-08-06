"use client";

import { useEffect, useState } from "react";

/**
 * Fetch-once module singleton: desktop and phone both render the stamp, but
 * a visit is counted exactly once per session no matter how many mount.
 */
let visitPromise: Promise<number | null> | null = null;

const getVisitNumber = () => {
    visitPromise ??= (async () => {
        try {
            let counted = false;
            try {
                counted = sessionStorage.getItem("os-counted") === "1";
            } catch { /* private mode */ }
            const res = await fetch("/api/visits", { method: counted ? "GET" : "POST" });
            if (!res.ok) return null;
            if (!counted) {
                try {
                    sessionStorage.setItem("os-counted", "1");
                } catch { /* private mode */ }
            }
            const count = Number((await res.json()).count);
            return Number.isFinite(count) && count > 0 ? count : null;
        } catch {
            return null;
        }
    })();
    return visitPromise;
};

const VisitorStamp = ({ className = "" }: { className?: string }) => {
    const [n, setN] = useState<number | null>(null);

    useEffect(() => {
        let alive = true;
        getVisitNumber().then((v) => {
            if (alive) setN(v);
        });
        return () => { alive = false; };
    }, []);

    if (n === null) return null;
    return (
        <span className={`stamp-visitor ${className}`} aria-label={`You are visitor number ${n}`}>
            VISITOR Nº {n.toLocaleString("en-US")}
        </span>
    );
};

export default VisitorStamp;
