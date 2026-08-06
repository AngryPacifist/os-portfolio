import { sfxFlick } from "@/utils/sound";
import { APP_IDS } from "@/components/os/apps/manifest";

/** The room count is the app count; keep the tour copy honest as apps change. */
const ROOMS = APP_IDS.length;

export type FoundEntry = {
    id: string;
    /** Shown once found. */
    title: string;
    desc: string;
    /** Shown while still hidden: a nudge, never a spoiler. */
    hint: string;
};

/* Registry order is display order: roughly gentle to buried. */
export const FOUND_LIST: FoundEntry[] = [
    {
        id: "play",
        title: "dropped the needle",
        desc: "the deck keeps spinning even after the window closes.",
        hint: "the deck is wound and waiting.",
    },
    {
        id: "theme",
        title: "flipped the lights",
        desc: "day or night, the machine keeps your choice.",
        hint: "the lights have a switch.",
    },
    {
        id: "screensaver",
        title: "caught the screensaver",
        desc: "an easter egg lives behind 75 seconds of stillness.",
        hint: "stop moving for a while.",
    },
    {
        id: "sign",
        title: "signed the wall",
        desc: "posted instantly, archived for good.",
        hint: "leave something behind.",
    },
    {
        id: "guest-dj",
        title: "queued a guest pick",
        desc: "a song from the wall played on the deck.",
        hint: "the wall can reach the deck.",
    },
    {
        id: "stamp",
        title: "got the letter stamped",
        desc: "RECEIVED, in red ink.",
        hint: "the mail here gets stamped.",
    },
    {
        id: "print",
        title: "ran the presses",
        desc: "the ledger, pressed into a front page.",
        hint: "the ledger can leave the machine.",
    },
    {
        id: "empty-trash",
        title: "tried to empty the trash",
        desc: "no. this machine keeps its history.",
        hint: "the bin refuses exactly one thing.",
    },
    {
        id: "company",
        title: "had company",
        desc: "someone else was on the desk at the same time.",
        hint: "the desk is sometimes shared.",
    },
    {
        id: "paint",
        title: "hung a piece on the wall",
        desc: "your strokes, archived for good.",
        hint: "the machine has a canvas.",
    },
    {
        id: "fortune",
        title: "took a fortune",
        desc: "the essays talk if you ask.",
        hint: "the terminal tells fortunes.",
    },
    {
        id: "vim",
        title: "escaped vim",
        desc: "you found the exit.",
        hint: "an editor waits in the terminal.",
    },
    {
        id: "sudo",
        title: "asked for root",
        desc: "no root here. one command is the exception.",
        hint: "root is worth a try.",
    },
    {
        id: "secret",
        title: "read .secret",
        desc: "the hidden file. put something that matters there.",
        hint: "ls doesn't show everything.",
    },
    {
        id: "tour",
        title: "opened every room",
        desc: `all ${ROOMS} apps, visited.`,
        hint: `this machine has ${ROOMS} rooms.`,
    },
];

/** Every window/app id on the machine; opening them all earns the tour.
    Sourced from the app manifest, so it never drifts out of sync. */
export const ALL_APP_IDS: string[] = APP_IDS;

const KEY = "os-found";
const APPS_KEY = "os-found-apps";

/** Map of found id → timestamp (ms). Safe everywhere: {} when unavailable. */
export function getFound(): Record<string, number> {
    try {
        const raw = localStorage.getItem(KEY);
        const val = raw ? JSON.parse(raw) : {};
        return val && typeof val === "object" && !Array.isArray(val) ? val : {};
    } catch {
        return {};
    }
}

function toast(text: string) {
    document.querySelectorAll(".found-toast").forEach((el) => el.remove());
    const el = document.createElement("div");
    el.className = "found-toast";
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3800);
}

/** Record a discovery. First time only: quiet chip + sound + live update. */
export function award(id: string): void {
    const entry = FOUND_LIST.find((f) => f.id === id);
    if (!entry) return;
    try {
        const map = getFound();
        if (map[id]) return;
        map[id] = Date.now();
        localStorage.setItem(KEY, JSON.stringify(map));
    } catch {
        return; /* private mode: nothing to persist against */
    }
    sfxFlick();
    toast(`found: ${entry.title}`);
    window.dispatchEvent(new CustomEvent("os-found"));
}

/** Call on every app open; awards the tour once all rooms are visited. */
export function noteAppOpened(id: string): void {
    if (!ALL_APP_IDS.includes(id)) return;
    try {
        const raw = localStorage.getItem(APPS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const seen: string[] = Array.isArray(parsed) ? parsed : [];
        if (!seen.includes(id)) {
            seen.push(id);
            localStorage.setItem(APPS_KEY, JSON.stringify(seen));
        }
        if (ALL_APP_IDS.every((a) => seen.includes(a))) award("tour");
    } catch {
        /* private mode */
    }
}
