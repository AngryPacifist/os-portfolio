"use client";

import { useEffect, useRef, useState } from "react";
import { trashItems } from "@/utils/os-data";
import { sfxClunk } from "@/utils/sound";
import { award } from "@/utils/found";

/** The bin. Every item in it was genuinely discarded building this site,
    and none of it is actually gone. Emptying is refused on principle. */
const TrashApp = () => {
    const [openIx, setOpenIx] = useState<number | null>(null);
    const [refused, setRefused] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (timer.current) clearTimeout(timer.current);
    }, []);

    const empty = () => {
        sfxClunk();
        award("empty-trash");
        setRefused(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setRefused(false), 6000);
    };

    return (
        <>
            <p className="mb-2 text-[11.5px]" style={{ color: "var(--faint)" }}>
                {trashItems.length} items, thrown out on the way here.
            </p>
            <div>
                {trashItems.map((t, i) => (
                    <div key={t.name} className="border-b" style={{ borderColor: "var(--line)" }}>
                        <button
                            onClick={() => setOpenIx(openIx === i ? null : i)}
                            aria-expanded={openIx === i}
                            className="flex w-full cursor-pointer items-center gap-2.5 py-2.5 text-left text-[13px]"
                            style={{ color: "var(--ink)" }}
                        >
                            <span aria-hidden className="text-[10px]" style={{ color: "var(--faint)" }}>
                                {openIx === i ? "▾" : "▸"}
                            </span>
                            <span>{t.name}</span>
                        </button>
                        {openIx === i && (
                            <p className="pb-3 pl-[22px] text-[12.5px] leading-relaxed" style={{ color: "var(--dim)" }}>
                                {t.note}
                            </p>
                        )}
                    </div>
                ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                    onClick={empty}
                    className="cursor-pointer rounded-lg border px-3.5 py-1.5 text-[11px] tracking-[0.06em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    style={{ borderColor: "var(--line)", color: "var(--dim)" }}
                >
                    Empty trash
                </button>
                {refused && (
                    <span className="text-[12px]" style={{ color: "var(--accent)" }} role="status">
                        no. this machine keeps its history.
                    </span>
                )}
            </div>
        </>
    );
};

export default TrashApp;
