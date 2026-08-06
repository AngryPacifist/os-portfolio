"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ThemeToggle from "./ThemeToggle";
import SoundToggle from "./SoundToggle";
import { sfxClose, sfxOpen } from "@/utils/sound";
import { noteAppOpened } from "@/utils/found";
import { MachineIcon } from "./icons";
import { useWalkman } from "./Walkman";
// Optional phone-dock companion; see ./companion/PhoneCat and ./companion/sprites.ts.
// import PhoneCat from "./companion/PhoneCat";
import VisitorStamp from "./VisitorStamp";
import Presence from "./Presence";
import { APPS, type AppView } from "./apps/registry";
import { PHONE_ORDER, PHONE_DOCK_IDS, renderIcon, type AppId } from "./apps/manifest";
import { site } from "@/config/site";

import type { FeedItem } from "@/utils/substack";

const glyph = "[&_svg]:h-6 [&_svg]:w-6 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.6]";

const Tile = ({ app, size, onOpen }: { app: AppView; size: number; onOpen: (id: string) => void }) => (
    <button
        onClick={() => onOpen(app.id)}
        aria-label={app.label}
        className={`grid cursor-pointer place-items-center rounded-2xl border ${glyph}`}
        style={{
            width: size,
            height: size,
            background: "var(--chrome)",
            borderColor: "var(--line)",
            color: "var(--dim)",
            ...(app.phoneTileStyle ?? app.tileStyle),
        }}
    >
        {renderIcon(app.icon, "phone")}
    </button>
);

/** Mobile build: the OS is a phone. Home screen of app tiles, full-screen apps, dock. */
const Phone = ({ feed = [] }: { feed?: FeedItem[] }) => {
    const [openId, setOpenId] = useState<string | null>(null);
    const [time, setTime] = useState("--:--");
    const { registerOpener } = useWalkman();
    const app = openId ? APPS[openId as AppId] : null;

    const openApp = (id: string) => {
        sfxOpen();
        noteAppOpened(id);
        setOpenId(id);
    };
    const goHome = () => {
        sfxClose();
        setOpenId(null);
    };

    useEffect(() => {
        const tick = () => setTime(new Date().toTimeString().slice(0, 5));
        tick();
        const t = setInterval(tick, 30_000);
        return () => clearInterval(t);
    }, []);

    // The shell mini-deck's open action routes here too, so a tap on the
    // collapsed player opens walkman.app on the phone surface as well.
    useEffect(() => registerOpener(() => setOpenId("walkman")), [registerOpener]);

    const gridApps = PHONE_ORDER.filter((id) => !PHONE_DOCK_IDS.includes(id)).map((id) => APPS[id]);
    const dockApps = PHONE_DOCK_IDS.map((id) => APPS[id]);

    return (
        <div className="relative flex h-dvh flex-col overflow-hidden md:hidden">
            {/* status bar */}
            <div className="z-10 flex items-center justify-between px-5 pb-1.5 pt-3 text-[11px]" style={{ color: "var(--dim)" }}>
                <span className="tabular-nums">{time}</span>
                <span
                    className="flex items-center gap-1.5 tracking-[0.14em] [&_svg]:h-[13px] [&_svg]:w-[13px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.5]"
                    style={{ color: "var(--accent)" }}
                >
                    <MachineIcon /> {site.os}
                </span>
                <span className="flex items-center gap-3">
                    <SoundToggle />
                    <ThemeToggle />
                </span>
            </div>

            {/* home screen */}
            <div className="flex flex-1 flex-col justify-between overflow-auto px-6 pb-4 pt-4">
                <div>
                    <h1
                        className="font-extrabold leading-none tracking-[-0.03em]"
                        style={{ fontFamily: "var(--sans)", fontSize: 34, color: "var(--ink)" }}
                    >
                        {site.brand}
                    </h1>
                    <p className="mt-1 text-[11.5px]" style={{ color: "var(--dim)" }}>
                        {site.blurb}
                    </p>
                    <button
                        onClick={() => openApp("ledger")}
                        className="mt-1.5 cursor-pointer text-[11.5px] underline underline-offset-4"
                        style={{ color: "var(--accent)" }}
                    >
                        Open the ledger for the receipts →
                    </button>
                    <div className="mb-5 mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <VisitorStamp />
                        <Presence />
                    </div>
                    <div className="grid grid-cols-4 gap-x-4 gap-y-5">
                        {gridApps.map((a) => (
                            <div key={a.id} className="flex flex-col items-center gap-1.5">
                                <Tile app={a} size={58} onOpen={openApp} />
                                <span className="text-[10px]" style={{ color: "var(--dim)" }}>{a.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* dock (optionally, a companion asleep on top; see PhoneCat) */}
                <div className="mt-6">
                    {/* <PhoneCat /> */}
                    <div
                        className="mx-auto mb-1 flex w-full max-w-[320px] justify-between rounded-3xl border px-4 py-3"
                        style={{ background: "var(--panel)", borderColor: "var(--line)" }}
                    >
                        {dockApps.map((a) => <Tile key={a.id} app={a} size={54} onOpen={openApp} />)}
                    </div>
                </div>
            </div>

            {/* full-screen app */}
            <AnimatePresence>
                {app && (
                    <motion.div
                        key={app.id}
                        initial={{ y: "6%", opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: "6%", opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        className="absolute inset-0 z-20 flex flex-col"
                        style={{ background: "var(--bg)" }}
                    >
                        <div
                            className="flex items-center gap-3 border-b px-4 py-3 text-[12.5px]"
                            style={{ background: "var(--panel)", borderColor: "var(--line)", color: "var(--dim)" }}
                        >
                            <button onClick={goHome} className="cursor-pointer" style={{ color: "var(--accent)" }}>
                                ◂ Home
                            </button>
                            <span className="flex-1 text-center">{app.title}</span>
                            <span className="w-[46px]" aria-hidden />
                        </div>
                        <div
                            className={`flex-1 overflow-auto break-words p-4 text-[13.5px] leading-relaxed ${app.phoneBody === "ledger" ? "lg-body" : ""}`}
                            style={app.phoneBody === "dark"
                                ? { background: "#1C1C1C" }
                                : app.phoneBody === "ledger"
                                    ? undefined
                                    : { color: "var(--body-ink)" }}
                        >
                            {app.phoneRender(openApp, feed)}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default Phone;
