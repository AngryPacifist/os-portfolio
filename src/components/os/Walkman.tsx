"use client";

import {
    ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from "react";
import { PLAYLIST_ID, type Track } from "@/utils/playlist";
import { award } from "@/utils/found";

type YTPlayer = {
    playVideo: () => void;
    pauseVideo: () => void;
    nextVideo: () => void;
    previousVideo: () => void;
    loadVideoById: (id: string) => void;
    cueVideoById: (id: string) => void;
    cuePlaylist: (opts: { list: string; listType?: string; index?: number }) => void;
    setShuffle: (b: boolean) => void;
    setLoop: (b: boolean) => void;
    setVolume: (v: number) => void;
    getVideoData: () => { title?: string; author?: string } | undefined;
    getCurrentTime: () => number;
    getDuration: () => number;
    seekTo: (s: number, allowSeekAhead: boolean) => void;
    destroy: () => void;
};

type YTNamespace = {
    Player: new (el: HTMLElement, opts: {
        width?: string;
        height?: string;
        playerVars?: Record<string, string | number>;
        events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { target: YTPlayer; data: number }) => void;
            onError?: (e: { target: YTPlayer; data: number }) => void;
        };
    }) => YTPlayer;
};

declare global {
    interface Window {
        YT?: YTNamespace;
        onYouTubeIframeAPIReady?: () => void;
    }
}

/* YT.PlayerState numeric values (stable public API contract). */
const ENDED = 0, PLAYING = 1, PAUSED = 2, BUFFERING = 3, CUED = 5;

export type WalkmanStatus = "idle" | "cued" | "playing" | "paused" | "buffering";

type WalkmanContextValue = {
    status: WalkmanStatus;
    track: { title: string; artist: string } | null;
    queue: Track[];
    queuePos: number;
    volume: number;
    /** True while a guest pick from the wall is playing instead of the deck. */
    external: boolean;
    toggle: () => void;
    next: () => void;
    prev: () => void;
    jumpTo: (i: number) => void;
    playExternal: (id: string, title: string, artist: string) => void;
    changeVolume: (v: number) => void;
    seekTo: (frac: number) => void;
    getTimes: () => { current: number; duration: number };
    registerSlot: (el: HTMLElement) => () => void;
    registerOpener: (fn: () => void) => () => void;
    open: () => void;
};

const WalkmanContext = createContext<WalkmanContextValue | null>(null);

export const useWalkman = () => {
    const ctx = useContext(WalkmanContext);
    if (!ctx) throw new Error("useWalkman outside WalkmanProvider");
    return ctx;
};

const shuffle = (list: Track[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

type WalkmanProviderProps = {
    tracks: Track[];
    onOpen?: () => void;
    children: ReactNode;
};

export const WalkmanProvider = ({ tracks, onOpen, children }: WalkmanProviderProps) => {
    const [status, setStatus] = useState<WalkmanStatus>("idle");
    const [track, setTrack] = useState<{ title: string; artist: string } | null>(null);
    const [queue, setQueue] = useState<Track[]>(tracks);
    const [queuePos, setQueuePos] = useState(0);
    const [volume, setVolume] = useState(70);
    const [externalId, setExternalId] = useState<string | null>(null);
    const externalRef = useRef(false);

    const hostRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayer | null>(null);
    const readyRef = useRef(false);
    const queueRef = useRef<Track[]>(tracks);
    const posRef = useRef(0);
    const startedRef = useRef(false);
    const shuffledRef = useRef(false);
    const errorRunRef = useRef(0);
    const volumeRef = useRef(70);
    const slotsRef = useRef<HTMLElement[]>([]);
    const openersRef = useRef<(() => void)[]>([]);
    const statusRef = useRef<WalkmanStatus>("idle");
    statusRef.current = status;

    /* Shuffle the deck once, client-side, so SSR markup stays deterministic. */
    useEffect(() => {
        if (tracks.length === 0) return;
        const shuffled = shuffle(tracks);
        queueRef.current = shuffled;
        setQueue(shuffled);
        posRef.current = 0;
        setQueuePos(0);
        setTrack({ title: shuffled[0].title, artist: shuffled[0].artist });
        const p = playerRef.current;
        if (p && readyRef.current && !startedRef.current) p.cueVideoById(shuffled[0].id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const saved = Number(localStorage.getItem("os-walkman-vol"));
        if (Number.isFinite(saved) && saved >= 0 && saved <= 100 && saved !== 70) {
            volumeRef.current = saved;
            setVolume(saved);
            playerRef.current?.setVolume(saved);
        }
    }, []);

    const syncTrackFromPlayer = useCallback((p: YTPlayer) => {
        if (!externalRef.current && queueRef.current.length > 0) {
            const t = queueRef.current[posRef.current];
            if (t) setTrack({ title: t.title, artist: t.artist });
            return;
        }
        const data = p.getVideoData();
        if (data?.title) {
            setTrack({
                title: data.title,
                artist: (data.author ?? "").replace(/\s*-\s*Topic$/i, ""),
            });
        }
    }, []);

    const advance = useCallback((dir: 1 | -1, autoplay: boolean) => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        /* Any deck movement ends a guest pick. */
        externalRef.current = false;
        setExternalId(null);
        if (queueRef.current.length > 0) {
            const len = queueRef.current.length;
            posRef.current = (posRef.current + dir + len) % len;
            setQueuePos(posRef.current);
            const t = queueRef.current[posRef.current];
            setTrack({ title: t.title, artist: t.artist });
            if (autoplay) {
                startedRef.current = true;
                p.loadVideoById(t.id);
            } else {
                p.cueVideoById(t.id);
            }
        } else if (dir === 1) {
            p.nextVideo();
        } else {
            p.previousVideo();
        }
    }, []);

    /* Mount the player once inside the persistent overlay host. */
    useEffect(() => {
        let cancelled = false;
        /* Captured for cleanup: the ref is stable across this mount-once effect,
           and reading it here avoids the stale-ref-in-cleanup lint. */
        const host = hostRef.current;

        const init = () => {
            const YT = window.YT;
            if (cancelled || !YT || !host || playerRef.current) return;
            const mount = document.createElement("div");
            host.appendChild(mount);
            playerRef.current = new YT.Player(mount, {
                width: "100%",
                height: "100%",
                playerVars: {
                    controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3,
                    playsinline: 1, rel: 0,
                },
                events: {
                    onReady: (e) => {
                        if (cancelled) return;
                        readyRef.current = true;
                        e.target.setVolume(volumeRef.current);
                        if (queueRef.current.length > 0) {
                            e.target.cueVideoById(queueRef.current[posRef.current].id);
                        } else {
                            e.target.cuePlaylist({
                                list: PLAYLIST_ID,
                                index: Math.floor(Math.random() * 60),
                            });
                        }
                    },
                    onStateChange: (e) => {
                        if (cancelled) return;
                        if (e.data === PLAYING) {
                            errorRunRef.current = 0;
                            /* Fallback mode only: shuffle YT's own queue once it exists. */
                            if (queueRef.current.length === 0 && !shuffledRef.current) {
                                shuffledRef.current = true;
                                e.target.setShuffle(true);
                                e.target.setLoop(true);
                            }
                            syncTrackFromPlayer(e.target);
                            setStatus("playing");
                            award("play");
                        } else if (e.data === PAUSED) {
                            setStatus("paused");
                        } else if (e.data === BUFFERING) {
                            setStatus("buffering");
                        } else if (e.data === CUED) {
                            syncTrackFromPlayer(e.target);
                            setStatus((s) => (s === "idle" || s === "cued" ? "cued" : s));
                        } else if (e.data === ENDED) {
                            advance(1, true);
                        }
                    },
                    onError: () => {
                        if (cancelled) return;
                        /* Region-blocked or unembeddable track: skip it, but stop
                           if a full lap of the deck errors in a row. */
                        errorRunRef.current += 1;
                        const lap = Math.max(queueRef.current.length, 8);
                        if (errorRunRef.current < lap) advance(1, startedRef.current);
                        else setStatus("idle");
                    },
                },
            });
        };

        if (window.YT?.Player) {
            init();
        } else {
            const prev = window.onYouTubeIframeAPIReady;
            window.onYouTubeIframeAPIReady = () => {
                prev?.();
                init();
            };
            if (!document.getElementById("yt-iframe-api")) {
                const tag = document.createElement("script");
                tag.id = "yt-iframe-api";
                tag.src = "https://www.youtube.com/iframe_api";
                document.head.appendChild(tag);
            }
        }

        return () => {
            cancelled = true;
            readyRef.current = false;
            try { playerRef.current?.destroy(); } catch { /* player half-built */ }
            playerRef.current = null;
            if (host) host.innerHTML = "";
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const toggle = useCallback(() => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        if (statusRef.current === "playing" || statusRef.current === "buffering") {
            p.pauseVideo();
        } else {
            startedRef.current = true;
            p.playVideo();
        }
    }, []);

    const next = useCallback(() => advance(1, startedRef.current), [advance]);

    const prev = useCallback(() => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        let t = 0;
        try { t = p.getCurrentTime(); } catch { /* not ready */ }
        if (t > 3) p.seekTo(0, true);
        else advance(-1, startedRef.current);
    }, [advance]);

    const jumpTo = useCallback((i: number) => {
        const p = playerRef.current;
        if (!p || !readyRef.current || queueRef.current.length === 0) return;
        externalRef.current = false;
        setExternalId(null);
        posRef.current = ((i % queueRef.current.length) + queueRef.current.length) % queueRef.current.length;
        setQueuePos(posRef.current);
        const t = queueRef.current[posRef.current];
        setTrack({ title: t.title, artist: t.artist });
        startedRef.current = true;
        p.loadVideoById(t.id);
    }, []);

    const playExternal = useCallback((id: string, title: string, artist: string) => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        externalRef.current = true;
        setExternalId(id);
        setTrack({ title, artist });
        startedRef.current = true;
        p.loadVideoById(id);
        award("guest-dj");
    }, []);

    const changeVolume = useCallback((v: number) => {
        const clamped = Math.max(0, Math.min(100, Math.round(v)));
        volumeRef.current = clamped;
        setVolume(clamped);
        playerRef.current?.setVolume(clamped);
        try { localStorage.setItem("os-walkman-vol", String(clamped)); } catch { /* private mode */ }
    }, []);

    const seekTo = useCallback((frac: number) => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return;
        try {
            const d = p.getDuration();
            if (d > 0) p.seekTo(d * Math.max(0, Math.min(1, frac)), true);
        } catch { /* not ready */ }
    }, []);

    const getTimes = useCallback(() => {
        const p = playerRef.current;
        if (!p || !readyRef.current) return { current: 0, duration: 0 };
        try {
            return { current: p.getCurrentTime() || 0, duration: p.getDuration() || 0 };
        } catch {
            return { current: 0, duration: 0 };
        }
    }, []);

    const registerSlot = useCallback((el: HTMLElement) => {
        slotsRef.current = [...slotsRef.current, el];
        return () => {
            slotsRef.current = slotsRef.current.filter((s) => s !== el);
        };
    }, []);

    const registerOpener = useCallback((fn: () => void) => {
        openersRef.current = [...openersRef.current, fn];
        return () => {
            openersRef.current = openersRef.current.filter((f) => f !== fn);
        };
    }, []);

    const open = useCallback(() => {
        onOpen?.();
        openersRef.current.forEach((f) => f());
    }, [onOpen]);

    const value = useMemo<WalkmanContextValue>(() => ({
        status, track, queue, queuePos, volume, external: externalId !== null,
        toggle, next, prev, jumpTo, playExternal, changeVolume, seekTo, getTimes,
        registerSlot, registerOpener, open,
    }), [status, track, queue, queuePos, volume, externalId, toggle, next, prev, jumpTo,
        playExternal, changeVolume, seekTo, getTimes, registerSlot, registerOpener, open]);

    return (
        <WalkmanContext.Provider value={value}>
            {children}
            <WalkmanOverlay
                hostRef={hostRef}
                slotsRef={slotsRef}
                statusRef={statusRef}
                open={open}
                posterId={externalId ?? queue[queuePos]?.id ?? null}
                status={status}
            />
        </WalkmanContext.Provider>
    );
};

type OverlayProps = {
    hostRef: React.RefObject<HTMLDivElement | null>;
    slotsRef: React.MutableRefObject<HTMLElement[]>;
    statusRef: React.MutableRefObject<WalkmanStatus>;
    open: () => void;
    posterId: string | null;
    status: WalkmanStatus;
};

/**
 * The single persistent home of the YT iframe. Docks over the walkman
 * window's art slot while the app is open (rect synced per frame, so it rides
 * window drags), collapses to a mini-deck when music plays with the app
 * closed, and hides only when nothing is playing. The iframe itself never
 * moves in the DOM: reparenting an iframe reloads it and kills playback.
 */
const WalkmanOverlay = ({ hostRef, slotsRef, statusRef, open, posterId, status }: OverlayProps) => {
    const shellRef = useRef<HTMLDivElement>(null);
    const [mode, setMode] = useState<"slot" | "mini" | "hidden">("hidden");
    const modeRef = useRef(mode);
    modeRef.current = mode;

    /* The poster covers every non-playing state, plus the first seconds of
       playback: exactly the window where YT draws its title/related chrome.
       It must lift after that; covering the whole playback is the
       hidden-player hack YT's embed terms prohibit. */
    const [veil, setVeil] = useState(true);
    useEffect(() => { setVeil(true); }, [posterId]);
    useEffect(() => {
        if (status !== "playing") {
            setVeil(true);
            return;
        }
        const t = setTimeout(() => setVeil(false), 4000);
        return () => clearTimeout(t);
    }, [status, posterId]);

    useEffect(() => {
        let raf = 0;
        const tick = () => {
            const shell = shellRef.current;
            if (!shell) return;
            const slot = slotsRef.current.find((el) => {
                if (!el.isConnected || el.offsetParent === null) return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
            });
            if (slot) {
                if (modeRef.current !== "slot") setMode("slot");
                const r = slot.getBoundingClientRect();
                /* Intersect the slot with every overflow-clipping ancestor
                   (window body scroll, window frame, desk edge) so the fixed
                   overlay never draws where the slot itself would be clipped. */
                let cl = 0, ct = 0, cr = window.innerWidth, cb = window.innerHeight;
                let anc = slot.parentElement;
                while (anc && anc !== document.body) {
                    const st = getComputedStyle(anc);
                    const clips = (v: string) =>
                        v === "auto" || v === "scroll" || v === "hidden" || v === "clip";
                    if (clips(st.overflowY) || clips(st.overflowX)) {
                        const a = anc.getBoundingClientRect();
                        cl = Math.max(cl, a.left);
                        ct = Math.max(ct, a.top);
                        cr = Math.min(cr, a.right);
                        cb = Math.min(cb, a.bottom);
                    }
                    anc = anc.parentElement;
                }
                const L = Math.max(r.left, cl), T = Math.max(r.top, ct);
                const R = Math.min(r.right, cr), B = Math.min(r.bottom, cb);
                if (R - L < 12 || B - T < 12) {
                    shell.style.visibility = "hidden";
                } else {
                    shell.style.visibility = "";
                    shell.style.left = `${L}px`;
                    shell.style.top = `${T}px`;
                    shell.style.width = `${R - L}px`;
                    shell.style.height = `${B - T}px`;
                    const host = hostRef.current;
                    if (host) {
                        /* Cover-crop the 16:9 player into the slot: Topic
                           uploads fill it edge to edge, no side bars. */
                        const u = Math.max(r.width / 16, r.height / 9);
                        const hw = 16 * u, hh = 9 * u;
                        host.style.left = `${r.left + (r.width - hw) / 2 - L}px`;
                        host.style.top = `${r.top + (r.height - hh) / 2 - T}px`;
                        host.style.width = `${hw}px`;
                        host.style.height = `${hh}px`;
                    }
                    const win = slot.closest<HTMLElement>(".os-window");
                    shell.style.zIndex = win ? getComputedStyle(win).zIndex : "30";
                }
            } else {
                const active = statusRef.current === "playing"
                    || statusRef.current === "paused"
                    || statusRef.current === "buffering";
                const nextMode = active ? "mini" : "hidden";
                if (modeRef.current !== nextMode) {
                    setMode(nextMode);
                    shell.style.cssText = "";
                    const host = hostRef.current;
                    if (host) host.style.cssText = "";
                }
                if (nextMode === "mini") {
                    const host = hostRef.current;
                    if (host) {
                        const w = shell.clientWidth, h = shell.clientHeight;
                        const u = Math.max(w / 16, h / 9);
                        const hw = 16 * u, hh = 9 * u;
                        host.style.left = `${(w - hw) / 2}px`;
                        host.style.top = `${(h - hh) / 2}px`;
                        host.style.width = `${hw}px`;
                        host.style.height = `${hh}px`;
                    }
                }
            }
        };
        /* rAF drives smooth drag-follow while the page paints; the interval
           backstop keeps mode/rect state correct in hidden tabs where rAF
           is paused (music keeps playing there). */
        const loop = () => {
            tick();
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        const backstop = setInterval(tick, 300);
        return () => {
            cancelAnimationFrame(raf);
            clearInterval(backstop);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div
            ref={shellRef}
            className={`wm-shell ${mode}`}
            data-status={status}
            aria-hidden={mode === "hidden"}
            onClick={mode === "mini" ? open : undefined}
        >
            <div ref={hostRef} className="wm-host" />
            {posterId && (
                <div className={`wm-poster ${veil ? "" : "off"}`} aria-hidden>
                    <PosterImg id={posterId} />
                </div>
            )}
            <div
                className="wm-shield"
                onClick={mode === "mini" ? open : undefined}
                role={mode === "mini" ? "button" : undefined}
                aria-label={mode === "mini" ? "Open walkman.app" : undefined}
            />
        </div>
    );
};

/** Cover art via YT thumbnails: maxres when it exists, else hqdefault
    (whose 4:3 letterbox bars fall outside the square center-crop). */
const PosterImg = ({ id }: { id: string }) => {
    const [src, setSrc] = useState(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);

    useEffect(() => {
        setSrc(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`);
    }, [id]);

    const fallback = () => {
        if (!src.endsWith("hqdefault.jpg")) setSrc(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`);
    };

    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={src}
            alt=""
            onError={fallback}
            onLoad={(e) => {
                /* A missing maxres returns YT's 120x90 gray placeholder. */
                if (e.currentTarget.naturalWidth < 300) fallback();
            }}
        />
    );
};
