"use client";

import { useEffect, useState } from "react";
import { SoundOnIcon, SoundOffIcon } from "./icons";
import { setSoundEnabled, sfxClose, soundEnabled } from "@/utils/sound";

const SoundToggle = () => {
    const [on, setOn] = useState(true);

    useEffect(() => {
        setOn(soundEnabled());
    }, []);

    const toggle = () => {
        const next = !on;
        setSoundEnabled(next);
        setOn(next);
        if (next) sfxClose();
    };

    return (
        <button
            onClick={toggle}
            aria-label={on ? "Mute interface sounds" : "Unmute interface sounds"}
            className="cursor-pointer transition-colors hover:text-[var(--accent)] [&_svg]:h-[17px] [&_svg]:w-[17px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.6]"
        >
            {on ? <SoundOnIcon /> : <SoundOffIcon />}
        </button>
    );
};

export default SoundToggle;
