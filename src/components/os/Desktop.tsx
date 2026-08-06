"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Boot from "./Boot";
import MenuBar from "./MenuBar";
import Dock from "./Dock";
import Window from "./Window";
import Screensaver from "./Screensaver";
import Phone from "./Phone";
import { APPS } from "./apps/registry";
import { APP_IDS } from "./apps/manifest";
import { WalkmanProvider } from "./Walkman";
// Optional desk companion. Draw sprites in ./companion/sprites.ts, then
// uncomment the import and the <DeskCats /> below to bring it to life.
// import DeskCats from "./companion/DeskCats";
import WelcomeToast from "./WelcomeToast";
import VisitorStamp from "./VisitorStamp";
import { sfxClose, sfxFlick, sfxOpen } from "@/utils/sound";
import { noteAppOpened } from "@/utils/found";
import { MachineIcon } from "./icons";
import { site } from "@/config/site";
import type { FeedItem } from "@/utils/substack";
import type { Track } from "@/utils/playlist";

type WinState = { open: boolean; z: number };

const Desktop = ({ feed = [], tracks = [] }: {
    feed?: FeedItem[];
    tracks?: Track[];
}) => {
    const [booted, setBooted] = useState(false);
    const [welcome, setWelcome] = useState(false);
    const zCounter = useRef(10);
    const [wins, setWins] = useState<Record<string, WinState>>({
        ledger: { open: true, z: 2 },
        about: { open: true, z: 1 },
    });

    const openWindow = (id: string) => {
        if (!wins[id]?.open) sfxOpen();
        noteAppOpened(id);
        setWins((prev) => ({
            ...prev,
            [id]: { open: true, z: ++zCounter.current },
        }));
    };

    const focusWindow = (id: string) => {
        /* Focusing counts as visiting: the default-open windows earn their
           tour credit the moment the visitor actually engages them. */
        noteAppOpened(id);
        setWins((prev) =>
            prev[id]?.z === zCounter.current
                ? prev
                : { ...prev, [id]: { open: true, z: ++zCounter.current } },
        );
    };

    const closeWindow = (id: string) => {
        sfxClose();
        setWins((prev) => ({ ...prev, [id]: { ...prev[id], open: false } }));
    };

    const openIds = new Set(Object.keys(wins).filter((id) => wins[id]?.open));

    /* Welcome note: once per session, shortly after the desk appears. */
    useEffect(() => {
        if (!booted) return;
        let seen = false;
        try {
            seen = sessionStorage.getItem("os-welcomed") === "1";
        } catch { /* private mode */ }
        if (seen) return;
        const show = setTimeout(() => {
            setWelcome(true);
            sfxFlick();
        }, 1600);
        const hide = setTimeout(() => dismissWelcome(), 16000);
        return () => {
            clearTimeout(show);
            clearTimeout(hide);
        };
    }, [booted]);

    const dismissWelcome = () => {
        setWelcome(false);
        try {
            sessionStorage.setItem("os-welcomed", "1");
        } catch { /* private mode */ }
    };

    return (
        <WalkmanProvider tracks={tracks} onOpen={() => openWindow("walkman")}>
        <div className="grain">
            {!booted && <Boot onDone={() => setBooted(true)} />}

            {/* Desktop OS */}
            <div className="hidden h-dvh flex-col md:flex">
                <MenuBar onOpen={openWindow} />
                <div className="relative flex-1 overflow-hidden">
                    {/* Desktop watermark: identity, not decoration */}
                    <div
                        aria-hidden
                        className="pointer-events-none absolute bottom-5 right-8 flex select-none items-center gap-5"
                        style={{ color: "var(--ink)", opacity: 0.04 }}
                    >
                        <span className="[&_svg]:h-[140px] [&_svg]:w-[140px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.1]">
                            <MachineIcon />
                        </span>
                        <span
                            className="font-extrabold leading-none tracking-[-0.04em]"
                            style={{ fontFamily: "var(--sans)", fontSize: 128 }}
                        >
                            {site.brand}
                        </span>
                    </div>
                    <AnimatePresence>
                        {APP_IDS.filter((id) => wins[id]?.open).map((id) => {
                            const app = APPS[id];
                            return (
                                <Window
                                    key={id}
                                    id={id}
                                    title={app.deskTitle ?? app.title}
                                    frame={app.frame}
                                    zIndex={wins[id].z}
                                    onClose={() => closeWindow(id)}
                                    onFocus={() => focusWindow(id)}
                                    bodyClassName={app.bodyClassName}
                                >
                                    {app.render(openWindow, feed)}
                                </Window>
                            );
                        })}
                    </AnimatePresence>
                    {/* <DeskCats /> */}
                    <div className="absolute bottom-8 left-3 z-[1]">
                        <VisitorStamp />
                    </div>
                    <WelcomeToast
                        show={welcome}
                        onOpenLedger={() => {
                            openWindow("ledger");
                            dismissWelcome();
                        }}
                        onDismiss={dismissWelcome}
                    />
                </div>
                <Dock openIds={openIds} onOpen={openWindow} />
            </div>

            {/* Mobile: phone OS */}
            <Phone feed={feed} />

            <Screensaver />
        </div>
        </WalkmanProvider>
    );
};

export default Desktop;
