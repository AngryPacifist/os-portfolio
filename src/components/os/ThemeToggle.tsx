"use client";

import { useEffect, useState } from "react";
import { SunIcon, MoonIcon } from "./icons";
import { sfxChain } from "@/utils/sound";
import { award } from "@/utils/found";

const ThemeToggle = () => {
    const [isNight, setIsNight] = useState(false);

    useEffect(() => {
        const explicit = document.documentElement.dataset.theme;
        if (explicit) setIsNight(explicit === "night");
        else setIsNight(window.matchMedia("(prefers-color-scheme: dark)").matches);
    }, []);

    const toggle = () => {
        const next = isNight ? "day" : "night";
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem("os-theme", next); } catch { /* private mode */ }
        setIsNight(!isNight);
        sfxChain();
        award("theme");
    };

    return (
        <button
            onClick={toggle}
            aria-label={isNight ? "Switch to day mode" : "Switch to night mode"}
            className="cursor-pointer transition-colors hover:text-[var(--accent)] [&_svg]:h-[17px] [&_svg]:w-[17px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.6]"
        >
            {isNight ? <SunIcon /> : <MoonIcon />}
        </button>
    );
};

export default ThemeToggle;
