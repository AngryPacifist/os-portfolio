"use client";

import { useEffect, useRef, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import SoundToggle from "./SoundToggle";
import Presence from "./Presence";
import { MachineIcon } from "./icons";
import { useWalkman } from "./Walkman";
import { site } from "@/config/site";

type MenuBarProps = {
    onOpen: (id: string) => void;
};

const Ticker = () => {
    const { track, status, open } = useWalkman();
    const clipRef = useRef<HTMLSpanElement>(null);
    const copyRef = useRef<HTMLSpanElement>(null);
    const [scrolling, setScrolling] = useState(false);
    const label = track ? `${track.title}${track.artist ? ` · ${track.artist}` : ""}` : "";

    useEffect(() => {
        const clip = clipRef.current;
        const copy = copyRef.current;
        if (!clip || !copy) return;
        setScrolling(copy.getBoundingClientRect().width > clip.clientWidth + 1);
    }, [label]);

    if (!track || status === "idle") return null;

    return (
        <button className="wm-ticker" onClick={open} aria-label="Open walkman.app">
            <span aria-hidden>{status === "paused" ? "❚❚" : "♪"}</span>
            <span ref={clipRef} className="wm-tickerclip">
                <span className={`wm-tickertext ${scrolling ? "scroll" : ""}`}>
                    <span ref={copyRef} className="wm-copy">{label}</span>
                    {scrolling && <span className="wm-copy" aria-hidden>{label}</span>}
                </span>
            </span>
        </button>
    );
};

const MenuBar = ({ onOpen }: MenuBarProps) => {
    const [time, setTime] = useState("--:--");

    useEffect(() => {
        const tick = () => setTime(new Date().toTimeString().slice(0, 5));
        tick();
        const t = setInterval(tick, 30_000);
        return () => clearInterval(t);
    }, []);

    return (
        <header className="z-50 flex items-center justify-between border-b px-4 py-2 text-[12.5px] backdrop-blur-sm md:px-5"
            style={{ background: "var(--menubar)", borderColor: "var(--line)", color: "var(--dim)" }}>
            <div
                className="flex items-center gap-2 font-semibold leading-none tracking-[0.06em] [&_svg]:block [&_svg]:h-[15px] [&_svg]:w-[15px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.5]"
                style={{ color: "var(--accent)" }}
            >
                <MachineIcon />
                <span className="pt-px">{site.os}</span>
                <span className="pl-3 font-normal tracking-normal"><Presence /></span>
            </div>
            <div className="flex items-center gap-4">
                <Ticker />
                <button
                    onClick={() => onOpen("hire")}
                    className="cursor-pointer rounded-md border px-2.5 py-1 text-[11.5px] tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)]"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                >
                    Hire
                </button>
                <SoundToggle />
                <ThemeToggle />
                <time className="tabular-nums">{time}</time>
            </div>
        </header>
    );
};

export default MenuBar;
