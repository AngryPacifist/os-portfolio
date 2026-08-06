"use client";

import { useEffect, useState } from "react";
import { FOUND_LIST, getFound } from "@/utils/found";

const foundDate = (ts: number) =>
    new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });

/**
 * found.log — a discovery log. Fills in as the visitor pokes around the OS.
 * State loads in an effect so SSR markup stays deterministic.
 */
const FoundApp = () => {
    const [found, setFound] = useState<Record<string, number>>({});

    useEffect(() => {
        const sync = () => setFound(getFound());
        sync();
        window.addEventListener("os-found", sync);
        return () => window.removeEventListener("os-found", sync);
    }, []);

    const n = FOUND_LIST.filter((f) => found[f.id]).length;
    const total = FOUND_LIST.length;
    const done = n === total;

    return (
        <>
            <div className="flex items-baseline justify-between">
                <span className="text-[11px] tracking-[0.14em]" style={{ color: "var(--faint)" }}>
                    DISCOVERY LOG
                </span>
                <span className="text-[13px] tabular-nums" style={{ color: "var(--ink)" }}>
                    {n} / {total}
                </span>
            </div>
            <div className="mt-2 h-[3px] rounded-full" style={{ background: "var(--line)" }}>
                <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{ width: `${(n / total) * 100}%`, background: "var(--accent)" }}
                />
            </div>
            <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--faint)" }}>
                a running log of what you&apos;ve noticed on this machine.
            </p>

            {done && (
                <div className="mt-3">
                    <span className="stamp-visitor">NOTHING LEFT TO FIND</span>
                </div>
            )}

            <div className="mt-2">
                {FOUND_LIST.map((f) => {
                    const ts = found[f.id];
                    return (
                        <div key={f.id} className="border-b py-2.5" style={{ borderColor: "var(--line)" }}>
                            {ts ? (
                                <>
                                    <div className="flex items-baseline justify-between gap-3">
                                        <span className="text-[13px]" style={{ color: "var(--ink)" }}>
                                            {f.title}
                                        </span>
                                        <span className="flex-none text-[10.5px]" style={{ color: "var(--faint)" }}>
                                            {foundDate(ts)}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-[11.5px]" style={{ color: "var(--dim)" }}>
                                        {f.desc}
                                    </p>
                                </>
                            ) : (
                                <>
                                    <span className="text-[13px] tracking-[0.2em]" style={{ color: "var(--faint)" }}>
                                        ???
                                    </span>
                                    <p className="mt-0.5 text-[11.5px] italic" style={{ color: "var(--faint)" }}>
                                        {f.hint}
                                    </p>
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        </>
    );
};

export default FoundApp;
