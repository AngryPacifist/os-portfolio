import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import {
    LedgerIcon, PenIcon, ChatIcon, MailIcon, BriefcaseIcon, FolderIcon,
    VinylIcon, TerminalIcon, CompassIcon, TrashIcon, PaletteIcon,
    AppIcon as ProductIcon,
} from "../icons";
import type { WindowFrame } from "../Window";
import { site } from "@/config/site";

/**
 * The app manifest: one source of truth for every app on the machine. This
 * holds the DATA only (no app component imports), so the terminal and found.log
 * can read the app list without an import cycle through the render layer. The
 * render functions live alongside this in ./registry, which merges the two.
 *
 * Adding an app? Add one entry here, then place its id in DOCK_GROUPS,
 * PHONE_ORDER (and PHONE_DOCK_IDS if it belongs in the phone dock), and
 * TERMINAL_ORDER if it should list in the terminal. found.log's tour counts
 * these automatically.
 */

export type AppId =
    | "ledger" | "about" | "aurora" | "beacon" | "cobalt" | "drift"
    | "writing" | "hire" | "projects" | "contact" | "guestbook" | "walkman"
    | "terminal" | "found" | "trash" | "paint";

/** An image-based tile icon, sized per surface (dock tiles run ~4px smaller
    than phone tiles). SVG icons are plain nodes, sized by each surface's CSS. */
type ImageIcon = { src: string; className: string; dockPx: number; phonePx: number };
type AppIcon = ReactNode | ImageIcon;

export type AppMeta = {
    id: AppId;
    /** Base title: the phone window header, and the fallback for the others. */
    title: string;
    /** Desktop window title, when it carries a longer suffix. */
    deskTitle?: string;
    /** Dock tooltip, when it differs from the title. */
    dockTitle?: string;
    /** Phone home-screen tile label. */
    label: string;
    icon: AppIcon;
    /** Branded tile background, on both dock and phone. */
    tileStyle?: CSSProperties;
    /** Phone-only tile background override (the terminal's dark tile). */
    phoneTileStyle?: CSSProperties;
    /** Desktop window position and width. */
    frame: WindowFrame;
    /** Desktop window body class; Window defaults to "os-body" when unset. */
    bodyClassName?: string;
    /** Phone full-screen body variant. */
    phoneBody?: "dark" | "ledger";
    /** Terminal `ls` name; its presence also makes the app `open`-able. */
    terminalFile?: string;
};

const isImageIcon = (icon: AppIcon): icon is ImageIcon =>
    typeof icon === "object" && icon !== null && "src" in icon;

/** Resolve an app's icon for a surface: SVG nodes pass through (CSS sizes them);
    image icons render at that surface's pixel size. */
export const renderIcon = (icon: AppIcon, surface: "dock" | "phone"): ReactNode => {
    if (!isImageIcon(icon)) return icon;
    const px = surface === "dock" ? icon.dockPx : icon.phonePx;
    return <Image src={icon.src} alt="" width={px} height={px} className={icon.className} />;
};

/* Each example product tile carries its own accent. `color` tints the SVG mark
   so it reads on the dark tile. */
const AURORA_TILE: CSSProperties = { background: "#1C1C24", borderColor: "rgba(139,92,246,0.4)", color: "#8B5CF6" };
const BEACON_TILE: CSSProperties = { background: "#0B1512", borderColor: "rgba(47,191,166,0.4)", color: "#2FBFA6" };
const COBALT_TILE: CSSProperties = { background: "#0A0F1C", borderColor: "rgba(59,130,246,0.4)", color: "#3B82F6" };
const DRIFT_TILE: CSSProperties = { background: "#0A140D", borderColor: "rgba(52,153,90,0.4)", color: "#34995A" };

export const APP_META: Record<AppId, AppMeta> = {
    ledger: {
        id: "ledger", title: "ledger.app", label: "Ledger",
        icon: <LedgerIcon />,
        frame: { left: "4%", top: "4%", width: "min(54%, 760px)" },
        bodyClassName: "os-body lg-body", phoneBody: "ledger",
        terminalFile: "ledger.app",
    },
    about: {
        id: "about", title: "about.txt", label: "About",
        icon: { src: "/assets/avatar.png", className: "rounded-full object-cover", dockPx: 30, phonePx: 34 },
        frame: { right: "3%", top: "7%", width: "min(34%, 460px)" },
        terminalFile: "about.txt",
    },
    aurora: {
        id: "aurora", title: "aurora.app", dockTitle: "Aurora, my flagship", label: "Aurora",
        icon: <ProductIcon />,
        tileStyle: AURORA_TILE,
        frame: { left: "24%", top: "12%", width: "min(40%, 520px)" },
        bodyClassName: "os-body !bg-[#1C1C24]", phoneBody: "dark",
        terminalFile: "aurora.app",
    },
    beacon: {
        id: "beacon", title: "beacon.app", dockTitle: "beacon.example.com", label: "Beacon",
        icon: <ProductIcon />,
        tileStyle: BEACON_TILE,
        frame: { left: "12%", top: "24%", width: "min(34%, 440px)" },
        terminalFile: "beacon.app",
    },
    cobalt: {
        id: "cobalt", title: "cobalt.app", dockTitle: "cobalt.example.com", label: "Cobalt",
        icon: <ProductIcon />,
        tileStyle: COBALT_TILE,
        frame: { left: "36%", top: "20%", width: "min(38%, 480px)" },
        terminalFile: "cobalt.app",
    },
    drift: {
        id: "drift", title: "drift.app", dockTitle: "drift.example.com", label: "Drift",
        icon: <ProductIcon />,
        tileStyle: DRIFT_TILE,
        frame: { left: "46%", top: "28%", width: "min(34%, 440px)" },
        terminalFile: "drift.app",
    },
    writing: {
        id: "writing", title: "writing.app",
        deskTitle: "writing.app · essays and notes", label: "Writing",
        icon: <PenIcon />,
        frame: { left: "18%", top: "9%", width: "min(46%, 600px)" },
        terminalFile: "writing.app",
    },
    hire: {
        id: "hire", title: "hire.app", deskTitle: "hire.app — work with me", label: "Hire",
        icon: <BriefcaseIcon />,
        frame: { left: "30%", top: "8%", width: "min(38%, 500px)" },
        terminalFile: "hire.app",
    },
    projects: {
        id: "projects", title: "projects/", label: "Projects",
        icon: <FolderIcon />,
        frame: { left: "10%", top: "10%", width: "min(38%, 500px)" },
        terminalFile: "projects/",
    },
    contact: {
        id: "contact", title: "contact.app", label: "Contact",
        icon: <MailIcon />,
        frame: { left: "40%", top: "14%", width: "min(34%, 440px)" },
        terminalFile: "contact.app",
    },
    guestbook: {
        id: "guestbook", title: "guestbook.app", label: "Guestbook",
        icon: <ChatIcon />,
        frame: { left: "8%", top: "10%", width: "min(34%, 440px)" },
        bodyClassName: "os-body gb-body",
        terminalFile: "guestbook.app",
    },
    walkman: {
        id: "walkman", title: "walkman.app",
        deskTitle: `walkman.app — ${site.playlistName}`, label: "Walkman",
        icon: <VinylIcon />,
        frame: { right: "5%", top: "13%", width: "min(27%, 350px)" },
        bodyClassName: "os-body wm-body",
        terminalFile: "walkman.app",
    },
    terminal: {
        id: "terminal", title: "terminal — bash(ful)", dockTitle: "terminal", label: "Terminal",
        icon: <TerminalIcon />,
        phoneTileStyle: { background: "#0C0B09", borderColor: "rgba(217, 164, 65, 0.35)" },
        frame: { left: "22%", top: "16%", width: "min(44%, 580px)" },
        bodyClassName: "os-body term-body", phoneBody: "dark",
        /* No terminalFile: you're inside it, so it doesn't list itself. */
    },
    found: {
        id: "found", title: "found.log", label: "Found",
        icon: <CompassIcon />,
        frame: { right: "8%", top: "10%", width: "min(30%, 400px)" },
        terminalFile: "found.log",
    },
    trash: {
        id: "trash", title: "trash", label: "Trash",
        icon: <TrashIcon />,
        frame: { right: "12%", top: "24%", width: "min(30%, 400px)" },
        terminalFile: "trash/",
    },
    paint: {
        id: "paint", title: "paint.app", label: "Paint",
        icon: <PaletteIcon />,
        frame: { left: "36%", top: "9%", width: "min(30%, 380px)" },
        terminalFile: "paint.app",
    },
};

/** Every app id, in manifest order. found.log's tour is exactly this set. */
export const APP_IDS = Object.keys(APP_META) as AppId[];

/** Desktop dock, grouped by the dividers between clusters. */
export const DOCK_GROUPS: AppId[][] = [
    ["ledger", "about"],
    ["aurora", "beacon", "cobalt", "drift"],
    ["writing", "hire", "projects", "guestbook", "contact"],
    ["walkman", "terminal", "paint", "found"],
    ["trash"],
];

/** Phone home screen order; ids in PHONE_DOCK_IDS drop out of the grid into the
    dock strip at the bottom. */
export const PHONE_ORDER: AppId[] = [
    "ledger", "about", "aurora", "beacon", "cobalt", "drift", "writing",
    "walkman", "terminal", "paint", "found", "hire", "projects", "guestbook",
    "contact", "trash",
];
export const PHONE_DOCK_IDS: AppId[] = ["ledger", "writing", "hire", "contact"];

/** Terminal `ls` order. */
const TERMINAL_ORDER: AppId[] = [
    "ledger", "about", "aurora", "beacon", "cobalt", "drift", "writing",
    "hire", "projects", "guestbook", "contact", "walkman", "paint", "found", "trash",
];
export const TERMINAL_FILES: string[] = TERMINAL_ORDER.map(
    (id) => APP_META[id].terminalFile as string,
);

/** `open <arg>` targets: each app's terminal filename and its bare id map to it. */
export const TERMINAL_OPENABLE: Record<string, AppId> = (() => {
    const map: Record<string, AppId> = {};
    for (const id of APP_IDS) {
        const file = APP_META[id].terminalFile;
        if (file) { map[file] = id; map[id] = id; }
    }
    return map;
})();
