import type { ReactNode } from "react";
import type { FeedItem } from "@/utils/substack";
import { APP_IDS, APP_META, type AppId, type AppMeta } from "./manifest";
import LedgerApp from "./LedgerApp";
import AboutApp from "./AboutApp";
import WritingApp from "./WritingApp";
import { AuroraApp, BeaconApp, CobaltApp, DriftApp } from "./ProductApps";
import { ContactApp, GuestbookApp } from "./ContactApp";
import { HireApp, ProjectsApp } from "./WorkApps";
import WalkmanApp from "./WalkmanApp";
import TerminalApp from "./TerminalApp";
import FoundApp from "./FoundApp";
import TrashApp from "./TrashApp";
import PaintApp from "./PaintApp";

/**
 * The render layer: pairs each manifest entry with the component that fills its
 * window. This is the only place that imports the app components, so the
 * manifest (and everything that reads it) stays free of that dependency.
 */

type Open = (id: string) => void;
type Render = (open: Open, feed: FeedItem[]) => ReactNode;

const RENDER: Record<AppId, Render> = {
    ledger: () => <LedgerApp />,
    about: () => <AboutApp />,
    aurora: () => <AuroraApp />,
    beacon: () => <BeaconApp />,
    cobalt: () => <CobaltApp />,
    drift: () => <DriftApp />,
    writing: (_open, feed) => <WritingApp feed={feed} />,
    hire: (open) => <HireApp onOpenContact={() => open("contact")} />,
    projects: () => <ProjectsApp />,
    contact: () => <ContactApp />,
    guestbook: () => <GuestbookApp />,
    walkman: () => <WalkmanApp />,
    terminal: (open) => <TerminalApp onOpen={open} />,
    found: () => <FoundApp />,
    trash: () => <TrashApp />,
    paint: () => <PaintApp />,
};

/** Per-app phone render overrides. The terminal needs its own full-bleed dark
    frame on phone (the windowed `term-body` class doesn't apply there). */
const PHONE_RENDER: Partial<Record<AppId, Render>> = {
    terminal: (open) => (
        <div className="-m-4 flex min-h-full flex-col p-4" style={{ background: "#0C0B09" }}>
            <TerminalApp onOpen={open} />
        </div>
    ),
};

export type AppView = AppMeta & { render: Render; phoneRender: Render };

/** The manifest, each entry paired with its desktop and phone render. */
export const APPS: Record<AppId, AppView> = Object.fromEntries(
    APP_IDS.map((id) => [id, {
        ...APP_META[id],
        render: RENDER[id],
        phoneRender: PHONE_RENDER[id] ?? RENDER[id],
    }]),
) as Record<AppId, AppView>;
