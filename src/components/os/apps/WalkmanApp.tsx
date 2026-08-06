"use client";

import { useEffect, useRef, useState } from "react";
import { useWalkman } from "../Walkman";
import { sfxClunk, sfxWind } from "@/utils/sound";
import { site } from "@/config/site";

const fmt = (s: number) => {
    if (!Number.isFinite(s) || s <= 0) return "0:00";
    const m = Math.floor(s / 60);
    const r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, "0")}`;
};

const WalkmanApp = () => {
    const wm = useWalkman();
    const slotRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const nowRef = useRef<HTMLButtonElement>(null);
    const [times, setTimes] = useState({ current: 0, duration: 0 });
    const playing = wm.status === "playing" || wm.status === "buffering";

    useEffect(() => {
        const el = slotRef.current;
        if (!el) return;
        return wm.registerSlot(el);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const t = setInterval(() => setTimes(wm.getTimes()), 500);
        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* Keep the current track visible as the deck advances. */
    useEffect(() => {
        const box = listRef.current;
        const row = nowRef.current;
        if (!box || !row) return;
        if (row.offsetTop < box.scrollTop + 8) {
            box.scrollTop = Math.max(0, row.offsetTop - 8);
        } else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight - 8) {
            box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight + 8;
        }
    }, [wm.queuePos, wm.queue.length]);

    const doToggle = () => {
        sfxClunk();
        wm.toggle();
    };
    const doNext = () => {
        sfxWind();
        wm.next();
    };
    const doPrev = () => {
        sfxWind();
        wm.prev();
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === " ") { e.preventDefault(); doToggle(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); doNext(); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); doPrev(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); wm.changeVolume(wm.volume + 5); }
        else if (e.key === "ArrowDown") { e.preventDefault(); wm.changeVolume(wm.volume - 5); }
    };

    const frac = times.duration > 0 ? Math.min(times.current / times.duration, 1) : 0;
    /* Index column sized to the longest track number (mono font: 1ch per digit). */
    const numWidth = `${Math.max(2, String(wm.queue.length).length)}ch`;

    return (
        <div tabIndex={0} onKeyDown={onKeyDown} className="flex h-full min-h-0 flex-col outline-none">
            {/* The persistent shell iframe docks over this slot while it's visible. */}
            <div ref={slotRef} className="wm-art" aria-label="Album art" />

            <div className="mt-3 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                    <div className="truncate text-[13.5px]" style={{ color: "var(--ink)" }}>
                        {wm.track?.title ?? site.playlistName}
                    </div>
                    <div className="truncate text-[11.5px]" style={{ color: "var(--dim)" }}>
                        {wm.track?.artist ?? "press play"}
                    </div>
                </div>
                <span
                    className="whitespace-nowrap rounded-full border px-2 py-[2px] text-[10px] tracking-[0.12em]"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                >
                    SHUFFLE
                </span>
            </div>

            <div
                className="wm-progress mt-3"
                onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    wm.seekTo((e.clientX - r.left) / r.width);
                }}
                role="slider"
                aria-label="Seek"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(frac * 100)}
            >
                <span style={{ width: `${frac * 100}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[10.5px] tabular-nums" style={{ color: "var(--faint)" }}>
                <span>{fmt(times.current)}</span>
                <span>{fmt(times.duration)}</span>
            </div>

            <div className="mt-2.5 flex items-center gap-2">
                <button className="wm-btn" aria-label="Previous track" onClick={doPrev}>◂◂</button>
                <button className="wm-btn primary" aria-label={playing ? "Pause" : "Play"} onClick={doToggle}>
                    {playing ? "❚❚" : "▶"}
                </button>
                <button className="wm-btn" aria-label="Next track" onClick={doNext}>▸▸</button>
                <span className="flex-1" />
                <input
                    type="range"
                    className="wm-vol"
                    min={0}
                    max={100}
                    step={1}
                    value={wm.volume}
                    onChange={(e) => wm.changeVolume(Number(e.target.value))}
                    aria-label="Volume"
                />
            </div>

            {wm.queue.length > 0 && (
                <div className="wm-queue" ref={listRef}>
                    {wm.queue.map((t, i) => (
                        <button
                            key={`${t.id}-${i}`}
                            ref={i === wm.queuePos ? nowRef : undefined}
                            className={`wm-qrow ${i === wm.queuePos && !wm.external ? "now" : ""}`}
                            onClick={() => {
                                sfxWind();
                                wm.jumpTo(i);
                            }}
                        >
                            <span className="flex-none whitespace-nowrap text-right tabular-nums" style={{ width: numWidth }}>
                                {i === wm.queuePos && !wm.external ? "♪" : i + 1}
                            </span>
                            <span className="truncate">{t.title}</span>
                            <span className="ml-auto flex-none truncate pl-2 text-[10.5px]" style={{ color: "var(--faint)", maxWidth: "38%" }}>
                                {t.artist}
                            </span>
                        </button>
                    ))}
                </div>
            )}

            <p className="mt-auto pt-3 text-[10.5px]" style={{ color: "var(--faint)" }}>
                deck: {site.playlistName} · plays on, even with this window closed
            </p>
        </div>
    );
};

export default WalkmanApp;
