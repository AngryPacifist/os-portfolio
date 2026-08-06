"use client";

/**
 * Optional desk companion engine. A creature (or two) walks the window title
 * bars, rides windows you drag, naps, and chases a toy. It is UNMOUNTED by
 * default (the desk ships empty); enable it by rendering <DeskCats /> in
 * Desktop.tsx and drawing real sprites in companion/sprites.ts.
 */

import { useEffect, useRef } from "react";
import {
    BASKET_FRAMES, BASKET_PALETTE, CatFrames, CatPalette,
    FEATHER_FRAMES, FEATHER_PALETTE,
    CREATURE_A_PALETTE, CREATURE_B_PALETTE, CREATURE_FRAMES,
} from "./sprites";
import { sfxFlick, sfxPurr } from "@/utils/sound";
import { award } from "@/utils/found";

const SCALE = 2;

const gridSize = (grid: string[]) => ({
    w: Math.max(...grid.map((r) => r.length)) * SCALE,
    h: grid.length * SCALE,
});

const drawFrame = (cv: HTMLCanvasElement, grid: string[], pal: CatPalette, flip: boolean) => {
    const { w, h } = gridSize(grid);
    if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (flip) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
    }
    grid.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
            const col = pal[row[x]];
            if (!col) continue;
            ctx.fillStyle = col;
            ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
        }
    });
    ctx.restore();
};

type CatName = "one" | "two";
type State =
    | "prespawn" | "enter" | "walk" | "sit" | "sleep"
    | "jump" | "fall" | "flee" | "pounce" | "groom" | "stumble"
    | "chase" | "stalk";

type Cat = {
    name: CatName;
    frames: CatFrames;
    pal: CatPalette;
    root: HTMLDivElement;
    cv: HTMLCanvasElement;
    /** Foot-center position in desk coordinates. */
    x: number;
    y: number;
    dir: -1 | 1; // -1 walks left (native sprite facing), 1 walks right (flipped)
    state: State;
    until: number;
    anim: keyof CatFrames;
    frameIx: number;
    frameAt: number;
    lastDraw: string;
    win: HTMLElement | null;
    relX: number;
    vy: number;
    arc: null | {
        fromX: number; fromY: number; toX: number; toY: number;
        start: number; dur: number; lift: number; toWin: HTMLElement | null;
    };
    pounceCooldown: number;
    nextFlick: number;
    chaseHopAt: number;
};

type Platform = { win: HTMLElement; left: number; right: number; top: number };

const rand = (a: number, b: number) => a + Math.random() * (b - a);

const DeskCats = () => {
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const desk = host.parentElement;
        if (!desk) return;

        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const makeCat = (name: CatName, frames: CatFrames, pal: CatPalette): Cat => {
            const root = document.createElement("div");
            root.className = "cat-root";
            const cv = document.createElement("canvas");
            root.appendChild(cv);
            host.appendChild(root);
            return {
                name, frames, pal, root, cv,
                x: 0, y: 0, dir: -1,
                state: "enter", until: 0,
                anim: "walk", frameIx: 0, frameAt: 0, lastDraw: "",
                win: null, relX: 0, vy: 0, arc: null, pounceCooldown: 0, nextFlick: 0,
                chaseHopAt: 0,
            };
        };

        const critterA = makeCat("one", CREATURE_FRAMES, CREATURE_A_PALETTE);
        const critterB = makeCat("two", CREATURE_FRAMES, CREATURE_B_PALETTE);
        const cats = [critterA, critterB];

        const heartAt = (x: number, y: number) => {
            const s = document.createElement("span");
            s.className = "cat-heart";
            s.textContent = "♥";
            s.style.left = `${x}px`;
            s.style.top = `${y}px`;
            host.appendChild(s);
            setTimeout(() => s.remove(), 900);
        };

        const heart = (cat: Cat) => {
            const { h } = gridSize(cat.frames[cat.anim][0]);
            heartAt(cat.x, cat.y - h - 6);
        };

        const floorY = () => host.clientHeight - 4;

        /* The newborns' basket, tucked bottom-left. Breathes; pettable. */
        const basket = document.createElement("div");
        basket.className = "cat-root";
        const basketCv = document.createElement("canvas");
        basket.appendChild(basketCv);
        host.appendChild(basket);
        const basketSize = gridSize(BASKET_FRAMES[0]);
        let basketIx = 0;
        const drawBasket = () => drawFrame(basketCv, BASKET_FRAMES[basketIx], BASKET_PALETTE, false);
        const placeBasket = () => {
            basket.style.transform =
                `translate3d(58px, ${Math.round(floorY() - basketSize.h + 2)}px, 0)`;
            basket.style.zIndex = "2";
        };
        drawBasket();
        basket.addEventListener("click", () => {
            heartAt(58 + basketSize.w / 2, floorY() - basketSize.h - 4);
            award("basket");
        });

        if (reduced) {
            /* Static tableau: both asleep in the bottom-right corner. */
            const place = (cat: Cat, dx: number) => {
                cat.anim = "sleep";
                drawFrame(cat.cv, cat.frames.sleep[0], cat.pal, false);
                const { w, h } = gridSize(cat.frames.sleep[0]);
                const x = host.clientWidth - dx;
                cat.root.style.transform = `translate3d(${x - w / 2}px, ${floorY() - h}px, 0)`;
                cat.root.style.zIndex = "2";
            };
            place(critterA, 90);
            place(critterB, 150);
            placeBasket();
            return () => { host.innerHTML = ""; };
        }

        const basketBreath = setInterval(() => {
            basketIx = basketIx === 0 ? 1 : 0;
            drawBasket();
        }, 1150);

        /* ---------- cursor tracking (desk-local) ---------- */
        const cursor = { x: -9999, y: -9999, speed: 0, lastX: 0, lastY: 0, lastT: 0 };
        const onMove = (e: PointerEvent) => {
            const r = desk.getBoundingClientRect();
            const x = e.clientX - r.left;
            const y = e.clientY - r.top;
            const t = performance.now();
            if (cursor.lastT) {
                const dt = Math.max(t - cursor.lastT, 1) / 1000;
                const d = Math.hypot(x - cursor.lastX, y - cursor.lastY);
                cursor.speed = cursor.speed * 0.7 + (d / dt) * 0.3;
            }
            cursor.lastX = x; cursor.lastY = y; cursor.lastT = t;
            cursor.x = x; cursor.y = y;
        };
        desk.addEventListener("pointermove", onMove);

        /* ---------- the feather toy ---------- */
        const toy = { held: false, x: -9999, y: -9999, ix: 0, frameAt: 0, restX: -1 };
        const feather = document.createElement("div");
        feather.className = "cat-root";
        feather.title = "the feather";
        const featherCv = document.createElement("canvas");
        feather.appendChild(featherCv);
        host.appendChild(feather);
        const featherSize = gridSize(FEATHER_FRAMES[0]);
        const drawFeather = () => drawFrame(featherCv, FEATHER_FRAMES[toy.ix], FEATHER_PALETTE, false);
        drawFeather();

        let pickedAt = 0;
        const dropToy = () => {
            if (!toy.held) return;
            toy.held = false;
            toy.restX = Math.max(40, Math.min(cursor.x, host.clientWidth - 40));
            desk.style.cursor = "";
            feather.style.pointerEvents = "";
        };
        feather.addEventListener("click", () => {
            if (toy.held) return;
            toy.held = true;
            pickedAt = performance.now();
            desk.style.cursor = "none";
            feather.style.pointerEvents = "none";
            sfxFlick();
            award("feather");
        });
        const onDeskClick = () => {
            if (toy.held && performance.now() - pickedAt > 250) dropToy();
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") dropToy();
        };
        desk.addEventListener("click", onDeskClick);
        window.addEventListener("keydown", onKey);

        /* ---------- surfaces ---------- */
        const platforms = (): Platform[] => {
            const deskR = desk.getBoundingClientRect();
            const wins = Array.from(desk.querySelectorAll<HTMLElement>(".os-window")).map((win) => {
                const r = win.getBoundingClientRect();
                return {
                    win,
                    left: r.left - deskR.left,
                    right: r.right - deskR.left,
                    top: r.top - deskR.top,
                    bottom: r.bottom - deskR.top,
                    z: Number(getComputedStyle(win).zIndex) || 0,
                };
            });
            /* A title bar hidden entirely behind a higher window is not a
               surface: cats only target bars a visitor can actually see. */
            return wins
                .filter((p) => p.right - p.left > 120 && p.top > 30)
                .filter((p) => !wins.some((o) =>
                    o.z > p.z
                    && o.left <= p.left + 10 && o.right >= p.right - 10
                    && o.top <= p.top - 4 && o.bottom >= p.top + 22,
                ));
        };

        const surfaceBounds = (cat: Cat): { left: number; right: number; y: number } => {
            if (cat.win?.isConnected) {
                const deskR = desk.getBoundingClientRect();
                const r = cat.win.getBoundingClientRect();
                return { left: r.left - deskR.left + 14, right: r.right - deskR.left - 14, y: r.top - deskR.top };
            }
            return { left: 14, right: host.clientWidth - 14, y: floorY() };
        };

        /* ---------- state helpers ---------- */
        const setState = (cat: Cat, state: State, dur: number, anim?: keyof CatFrames) => {
            cat.state = state;
            cat.until = performance.now() + dur;
            if (anim) { cat.anim = anim; cat.frameIx = 0; cat.frameAt = performance.now(); }
            if (anim === "sit") cat.nextFlick = performance.now() + rand(1400, 3400);
        };

        /* Nearest window reachable from the cat's current one in a given
           direction: side by side or slightly higher/lower. */
        const neighborOf = (cat: Cat, dir: -1 | 1) => {
            if (!cat.win?.isConnected) return null;
            const deskR = desk.getBoundingClientRect();
            const cur = cat.win.getBoundingClientRect();
            const curLeft = cur.left - deskR.left;
            const curRight = cur.right - deskR.left;
            const curTop = cur.top - deskR.top;
            let best: { x: number; y: number; win: HTMLElement; gap: number } | null = null;
            for (const p of platforms()) {
                if (p.win === cat.win) continue;
                const dy = p.top - curTop;
                if (dy < -220 || dy > 240) continue;
                const gap = dir === 1 ? p.left - curRight : curLeft - p.right;
                if (gap < -70 || gap > 260) continue;
                const x = dir === 1 ? p.left + 26 : p.right - 26;
                if (!best || gap < best.gap) best = { x, y: p.top, win: p.win, gap };
            }
            return best;
        };

        /* Jump physics scale with the leap: short hops are quick and low,
           long ones take longer and rise higher, so every arc reads natural. */
        const startArc = (cat: Cat, toX: number, toY: number, toWin: HTMLElement | null, state: State, durOverride?: number) => {
            const dist = Math.hypot(toX - cat.x, toY - cat.y);
            const rise = Math.max(0, cat.y - toY);
            const dur = durOverride ?? Math.min(820, Math.max(340, dist * 1.15));
            const lift = 34 + rise * 0.2 + Math.min(dist, 300) * 0.06;
            cat.arc = { fromX: cat.x, fromY: cat.y, toX, toY, start: performance.now(), dur, lift, toWin };
            cat.dir = toX < cat.x ? -1 : 1;
            setState(cat, state, dur + 60, "walk");
        };

        const decide = (cat: Cat) => {
            const other = cats.find((c) => c !== cat)!;
            const nearSleeper = other.state === "sleep" && other.win === cat.win && Math.abs(other.x - cat.x) < 140;
            if (nearSleeper && Math.random() < 0.5) return setState(cat, "sleep", rand(20000, 50000), "sleep");

            const r = Math.random();
            const jumpish = () => {
                if (cat.win) {
                    /* Any window in reach is a destination: side, higher (up
                       to a real cat's leap), or below. Floor drop otherwise. */
                    const deskR = desk.getBoundingClientRect();
                    const curTop = cat.win.getBoundingClientRect().top - deskR.top;
                    const hops = platforms().filter((p) => {
                        if (p.win === cat.win) return false;
                        const horiz = Math.max(p.left - cat.x, cat.x - p.right, 0);
                        const rise = curTop - p.top;
                        return horiz <= 240 && rise <= 230;
                    });
                    if (hops.length > 0 && Math.random() < 0.75) {
                        const p = hops[Math.floor(Math.random() * hops.length)];
                        const x = Math.max(p.left + 22, Math.min(cat.x + rand(-40, 40), p.right - 22));
                        startArc(cat, x, p.top, p.win, "jump");
                        return;
                    }
                    startArc(cat, cat.x + rand(-60, 60), floorY(), null, "jump");
                    return;
                }
                const ps = platforms().filter((p) => p.top < floorY() - 80);
                if (ps.length === 0) return setState(cat, "walk", rand(2500, 6000), "walk");
                const p = ps[Math.floor(Math.random() * ps.length)];
                startArc(cat, rand(p.left + 20, p.right - 20), p.top, p.win, "jump");
            };
            if (cat.name === "one") {
                if (r < 0.4) setState(cat, "walk", rand(2500, 6000), "walk");
                else if (r < 0.56) setState(cat, "sit", rand(2500, 7000), "sit");
                else if (r < 0.68) setState(cat, "groom", rand(3000, 6500), "groom");
                else if (r < 0.8) setState(cat, "sleep", rand(14000, 35000), "sleep");
                else jumpish();
            } else {
                if (r < 0.26) setState(cat, "walk", rand(2000, 4500), "walk");
                else if (r < 0.48) setState(cat, "sit", rand(4000, 11000), "sit");
                else if (r < 0.62) setState(cat, "groom", rand(3500, 8000), "groom");
                else if (r < 0.88) setState(cat, "sleep", rand(20000, 60000), "sleep");
                else jumpish();
            }
            if (cat.state === "walk" && Math.random() < 0.5) cat.dir = cat.dir === 1 ? -1 : 1;
        };

        /* ---------- interactions ---------- */
        const onClick = (cat: Cat) => () => {
            heart(cat);
            if (cat.name === "two") {
                /* She does not do touch. No purr either. */
                setState(cat, "flee", 4000, "walk");
                award("spook-critterB");
            } else {
                sfxPurr();
                if (Math.random() < 0.4) heart(cat);
                award("pet-critterA");
            }
        };
        critterA.root.addEventListener("click", onClick(critterA));
        critterB.root.addEventListener("click", onClick(critterB));

        /* Spawn lazily from the loop: the desk has no size until it's laid
           out, and on phones the desktop tree stays display:none entirely. */
        critterA.state = "prespawn";
        critterA.until = performance.now() + 1800;
        critterB.state = "prespawn";
        critterB.until = performance.now() + 7000;

        /* ---------- main loop ---------- */
        let last = performance.now();
        const tick = () => {
            const now = performance.now();
            const dt = Math.min((now - last) / 1000, 0.1);
            last = now;

            /* Desk hidden (mobile) or not laid out yet: nothing to simulate. */
            if (host.clientWidth === 0 || host.clientHeight === 0) return;
            placeBasket();

            for (const cat of cats) {
                if (cat.state === "prespawn") {
                    cat.root.style.visibility = "hidden";
                    if (now >= cat.until) {
                        cat.x = host.clientWidth + 40;
                        cat.y = floorY();
                        cat.dir = -1;
                        setState(cat, "enter", 0, "walk");
                        cat.root.style.visibility = "";
                    }
                    continue;
                }

                /* Window under the cat vanished or hid: fall. */
                if (cat.win && (!cat.win.isConnected || cat.win.offsetParent === null)) {
                    cat.win = null;
                    cat.vy = 0;
                    setState(cat, "fall", 3000, "walk");
                    cat.arc = null;
                }

                if (cat.win?.isConnected && cat.state !== "jump" && cat.state !== "fall") {
                    const b = surfaceBounds(cat);
                    cat.relX = Math.max(0, Math.min(cat.relX, b.right - b.left));
                    cat.x = b.left + cat.relX;
                    cat.y = b.y;
                }

                /* The feather outranks routine: Critter A chases, Critter B stalks. */
                if (toy.held && cat.state !== "jump" && cat.state !== "fall"
                    && cat.state !== "stumble" && cat.state !== "pounce" && cat.state !== "flee") {
                    if (cat.name === "one" && cat.state !== "chase") {
                        setState(cat, "chase", 1e9, "walk");
                    } else if (cat.name === "two" && cat.state !== "stalk") {
                        setState(cat, "stalk", 1e9, "sit");
                    }
                } else if (!toy.held && (cat.state === "chase" || cat.state === "stalk")) {
                    decide(cat);
                }

                const speedFor = cat.name === "one" ? 30 : 20;

                switch (cat.state) {
                    case "enter": {
                        cat.x -= 26 * dt;
                        if (cat.x < host.clientWidth * rand(0.55, 0.75)) decide(cat);
                        break;
                    }
                    case "walk": {
                        const b = surfaceBounds(cat);
                        let nx = cat.x + cat.dir * speedFor * dt;
                        const hitEdge = nx <= b.left || nx >= b.right;
                        if (hitEdge && cat.win) {
                            /* At a window's edge: sometimes cross to the next
                               window instead of turning around. */
                            const n = neighborOf(cat, cat.dir);
                            if (n && Math.random() < 0.5) {
                                startArc(cat, n.x, n.y, n.win, "jump");
                                break;
                            }
                        }
                        if (nx <= b.left) { nx = b.left; cat.dir = 1; }
                        if (nx >= b.right) { nx = b.right; cat.dir = -1; }
                        cat.x = nx;
                        if (cat.win) cat.relX = cat.x - b.left;
                        if (now >= cat.until) decide(cat);
                        break;
                    }
                    case "sit":
                    case "sleep":
                    case "groom": {
                        if (now >= cat.until) decide(cat);
                        break;
                    }
                    case "stumble": {
                        if (now >= cat.until) setState(cat, "sit", 900, "sit");
                        break;
                    }
                    case "jump":
                    case "pounce": {
                        const a = cat.arc;
                        if (!a) { decide(cat); break; }
                        const p = Math.min((now - a.start) / a.dur, 1);
                        const lift = a.lift * 4 * p * (1 - p);
                        cat.x = a.fromX + (a.toX - a.fromX) * p;
                        cat.y = a.fromY + (a.toY - a.fromY) * p - lift;
                        if (p >= 1) {
                            cat.y = a.toY;
                            cat.win = a.toWin;
                            if (a.toWin) {
                                const b = surfaceBounds(cat);
                                cat.relX = Math.max(0, Math.min(cat.x - b.left, b.right - b.left));
                            }
                            cat.arc = null;
                            if (cat.state === "pounce") {
                                if (toy.held) {
                                    /* Straight back on it (Critter A); back to
                                       watching distance (Critter B). */
                                    if (cat.name === "one") setState(cat, "chase", 1e9, "walk");
                                    else setState(cat, "stalk", 1e9, "sit");
                                } else {
                                    /* Post-pounce, Critter A grooms as if nothing happened. */
                                    setState(cat, "groom", 2600, "groom");
                                }
                            } else if (toy.held && cat.name === "one") {
                                setState(cat, "chase", 1e9, "walk");
                            } else {
                                decide(cat);
                            }
                        }
                        break;
                    }
                    case "fall": {
                        cat.vy += 900 * dt;
                        const prevY = cat.y;
                        cat.y += cat.vy * dt;
                        /* Catch the first title bar crossed on the way down. */
                        const caught = platforms().find((p) =>
                            cat.x >= p.left + 12 && cat.x <= p.right - 12
                            && prevY <= p.top && cat.y >= p.top,
                        );
                        if (caught) {
                            cat.y = caught.top;
                            cat.win = caught.win;
                            const b = surfaceBounds(cat);
                            cat.relX = Math.max(0, Math.min(cat.x - b.left, b.right - b.left));
                            cat.vy = 0;
                            setState(cat, "stumble", 600, "stumble");
                        } else if (cat.y >= floorY()) {
                            cat.y = floorY();
                            cat.vy = 0;
                            setState(cat, "stumble", 600, "stumble");
                        }
                        break;
                    }
                    case "chase": {
                        /* Critter A: full commitment. Runs the surfaces, climbs
                           windows toward the toy, pounces when it's in reach. */
                        const b = surfaceBounds(cat);
                        const dxT = toy.x - cat.x;
                        if (Math.abs(dxT) > 12) {
                            cat.dir = dxT > 0 ? 1 : -1;
                            cat.x = Math.max(b.left, Math.min(cat.x + cat.dir * 95 * dt, b.right));
                            if (cat.win) cat.relX = cat.x - b.left;
                            if (cat.anim !== "walk") { cat.anim = "walk"; cat.frameIx = 0; cat.frameAt = now; }
                        } else if (cat.anim !== "sit") {
                            cat.anim = "sit"; cat.frameIx = 0; cat.frameAt = now;
                        }
                        if (now < cat.chaseHopAt) break;
                        cat.chaseHopAt = now + 620;
                        const vert = b.y - toy.y; /* positive: toy above the surface */
                        if (Math.abs(dxT) < 140 && vert > -30 && vert < 200 && now > cat.pounceCooldown) {
                            const tx = Math.max(b.left, Math.min(toy.x, b.right));
                            startArc(cat, tx, b.y, cat.win, "pounce", 400);
                            cat.pounceCooldown = now + 1200;
                            if (Math.random() < 0.35) heart(cat);
                        } else if (vert > 120) {
                            /* Climb: any bar that sits nearer the toy. From
                               the floor he can launch to any height; between
                               windows a real cat's rise applies, which is
                               what makes a tall chase take the stairs. */
                            const ups = platforms().filter((p) => {
                                if (p.win === cat.win) return false;
                                const horiz = Math.max(p.left - cat.x, cat.x - p.right, 0);
                                if (cat.win && b.y - p.top > 230) return false;
                                return horiz <= 240
                                    && Math.abs(p.top - toy.y) < Math.abs(b.y - toy.y) - 30;
                            });
                            if (ups.length > 0) {
                                const p = ups.reduce((best, q) =>
                                    Math.abs((q.left + q.right) / 2 - toy.x)
                                        < Math.abs((best.left + best.right) / 2 - toy.x) ? q : best);
                                const x = Math.max(p.left + 22, Math.min(toy.x, p.right - 22));
                                startArc(cat, x, p.top, p.win, "jump");
                            }
                        } else if (vert < -90 && cat.win) {
                            /* Toy below: take a lower bar, else the floor. */
                            const downs = platforms().filter((p) =>
                                p.win !== cat.win && p.top > b.y + 40
                                && Math.max(p.left - cat.x, cat.x - p.right, 0) <= 200);
                            if (downs.length > 0) {
                                const p = downs.reduce((best, q) =>
                                    Math.abs(q.top - toy.y) < Math.abs(best.top - toy.y) ? q : best);
                                startArc(cat, Math.max(p.left + 22, Math.min(toy.x, p.right - 22)), p.top, p.win, "jump");
                            } else {
                                startArc(cat, cat.x + rand(-50, 50), floorY(), null, "jump");
                            }
                        } else if (cat.win && (toy.x < b.left - 20 || toy.x > b.right + 20)) {
                            /* Same altitude, different window: cross toward
                               the toy, or drop and relaunch from the floor. */
                            const cands = platforms().filter((p) => {
                                if (p.win === cat.win) return false;
                                if (Math.abs(b.y - p.top) > 230) return false;
                                const gap = Math.max(p.left - b.right, b.left - p.right);
                                return gap <= 260
                                    && Math.abs((p.left + p.right) / 2 - toy.x) < Math.abs(cat.x - toy.x);
                            });
                            if (cands.length > 0) {
                                const p = cands.reduce((best, q) =>
                                    Math.abs((q.left + q.right) / 2 - toy.x)
                                        < Math.abs((best.left + best.right) / 2 - toy.x) ? q : best);
                                startArc(cat, Math.max(p.left + 22, Math.min(toy.x, p.right - 22)), p.top, p.win, "jump");
                            } else {
                                startArc(cat, cat.x + (toy.x > cat.x ? 60 : -60), floorY(), null, "jump");
                            }
                        }
                        break;
                    }
                    case "stalk": {
                        /* Critter B: interested, from her own distance, on her
                           own terms. Hold the toy still near her and she
                           commits to one bat, then resumes pretending. */
                        const b = surfaceBounds(cat);
                        const dist = Math.hypot(toy.x - cat.x, toy.y - cat.y);
                        const stillFor = now - cursor.lastT;
                        cat.dir = toy.x > cat.x ? 1 : -1;
                        if (dist > 300) {
                            cat.x = Math.max(b.left, Math.min(cat.x + cat.dir * 26 * dt, b.right));
                            if (cat.win) cat.relX = cat.x - b.left;
                            if (cat.anim !== "walk") { cat.anim = "walk"; cat.frameIx = 0; cat.frameAt = now; }
                        } else if (dist < 110) {
                            cat.dir = (cat.dir === 1 ? -1 : 1) as -1 | 1;
                            cat.x = Math.max(b.left, Math.min(cat.x + cat.dir * 48 * dt, b.right));
                            if (cat.win) cat.relX = cat.x - b.left;
                            if (cat.anim !== "walk") { cat.anim = "walk"; cat.frameIx = 0; cat.frameAt = now; }
                        } else {
                            if (cat.anim !== "sit") { cat.anim = "sit"; cat.frameIx = 0; cat.frameAt = now; }
                            if (stillFor > 2000 && dist < 210 && now > cat.pounceCooldown
                                && Math.abs(toy.y - b.y) < 160) {
                                startArc(cat, Math.max(b.left, Math.min(toy.x, b.right)), b.y, cat.win, "pounce", 430);
                                cat.pounceCooldown = now + 7000;
                            }
                        }
                        break;
                    }
                    case "flee": {
                        const b = surfaceBounds(cat);
                        const away = cursor.x > cat.x ? -1 : 1;
                        cat.dir = away as -1 | 1;
                        const nx = cat.x + away * 85 * dt;
                        if ((nx <= b.left || nx >= b.right) && cat.win) {
                            /* Escape across to the next window if one is
                               in reach; otherwise bail to the floor. */
                            const n = neighborOf(cat, away as -1 | 1);
                            if (n) startArc(cat, n.x, n.y, n.win, "jump", 460);
                            else startArc(cat, nx <= b.left ? b.left - 50 : b.right + 50, floorY(), null, "jump", 450);
                            break;
                        }
                        cat.x = nx;
                        if (cat.win) {
                            cat.relX = cat.x - b.left;
                        } else if (cat.x < -46 || cat.x > host.clientWidth + 46) {
                            /* Cornered at the desk edge: slip off-screen and
                               pad back in from the other side. */
                            const exitedLeft = cat.x < -46;
                            cat.x = exitedLeft ? host.clientWidth + 40 : -40;
                            cat.dir = exitedLeft ? -1 : 1;
                            setState(cat, "walk", rand(1800, 3200), "walk");
                            break;
                        }
                        const dist = Math.hypot(cursor.x - cat.x, cursor.y - cat.y);
                        if (dist > 240 || now >= cat.until) setState(cat, "sit", rand(3000, 8000), "sit");
                        break;
                    }
                }

                /* Personality: Critter B relocates when the cursor crowds her. */
                if (cat.name === "two" && (cat.state === "sit" || cat.state === "walk")) {
                    const dist = Math.hypot(cursor.x - cat.x, cursor.y - cat.y);
                    if (dist < 90) {
                        setState(cat, "flee", 4000, "walk");
                        award("spook-critterB");
                    }
                }
                /* Personality: Critter A pounces at a fast-wiggling cursor. */
                if (
                    cat.name === "one" && now > cat.pounceCooldown
                    && (cat.state === "sit" || cat.state === "walk")
                ) {
                    const dist = Math.hypot(cursor.x - cat.x, cursor.y - cat.y);
                    if (dist < 150 && cursor.speed > 700) {
                        const b = surfaceBounds(cat);
                        const tx = Math.max(b.left, Math.min(cursor.x, b.right));
                        startArc(cat, tx, b.y, cat.win, "pounce", 420);
                        cat.pounceCooldown = now + 7000;
                    }
                }

                /* Sleeping cats get startled awake by a poke of the cursor. */
                if (cat.name === "two" && cat.state === "sleep") {
                    const dist = Math.hypot(cursor.x - cat.x, cursor.y - cat.y);
                    if (dist < 36) setState(cat, "flee", 4000, "walk");
                }

                /* Frame stepping. */
                const rate = cat.anim === "walk" ? 240
                    : cat.anim === "sleep" ? 900
                        : cat.anim === "groom" ? 430 : 0;
                const frames = cat.frames[cat.anim];
                if (rate > 0 && now - cat.frameAt > rate) {
                    cat.frameIx = (cat.frameIx + 1) % frames.length;
                    cat.frameAt = now;
                }
                /* Idle tail flick while sitting. */
                if (cat.anim === "sit" && cat.state === "sit" && cat.frames.sit.length > 1) {
                    if (cat.frameIx === 1 && now - cat.frameAt > 260) {
                        cat.frameIx = 0;
                        cat.frameAt = now;
                    } else if (cat.frameIx === 0 && now >= cat.nextFlick) {
                        cat.frameIx = 1;
                        cat.frameAt = now;
                        cat.nextFlick = now + rand(2200, 5200);
                    }
                }

                /* Render only when something visual changed. */
                const grid = frames[Math.min(cat.frameIx, frames.length - 1)];
                const flip = cat.dir === 1;
                const key = `${cat.anim}:${cat.frameIx}:${flip}`;
                if (key !== cat.lastDraw) {
                    drawFrame(cat.cv, grid, cat.pal, flip);
                    cat.lastDraw = key;
                }
                const { w, h } = gridSize(grid);
                cat.root.style.transform = `translate3d(${Math.round(cat.x - w / 2)}px, ${Math.round(cat.y - h)}px, 0)`;
                cat.root.style.zIndex = cat.win?.isConnected
                    ? getComputedStyle(cat.win).zIndex
                    : "2";
            }

            /* Feather: dangles from the cursor when held, rests where dropped. */
            if (toy.held) {
                toy.x = cursor.x;
                toy.y = cursor.y + 12;
            } else {
                toy.x = -9999;
                toy.y = -9999;
            }
            const flutter = toy.held ? (cursor.speed > 90 ? 150 : 380) : 1400;
            if (now - toy.frameAt > flutter) {
                toy.ix = (toy.ix + 1) % FEATHER_FRAMES.length;
                toy.frameAt = now;
                drawFeather();
            }
            const restX = toy.restX >= 0 ? toy.restX : host.clientWidth - 150;
            const fx = (toy.held ? cursor.x : restX) - featherSize.w / 2;
            const fy = toy.held ? cursor.y - 4 : floorY() - featherSize.h + 4;
            feather.style.transform = `translate3d(${Math.round(fx)}px, ${Math.round(fy)}px, 0)`;
            feather.style.zIndex = toy.held ? "80" : "2";
        };

        let raf = 0;
        const loop = () => {
            tick();
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        const backstop = setInterval(tick, 300);

        return () => {
            cancelAnimationFrame(raf);
            clearInterval(backstop);
            clearInterval(basketBreath);
            desk.removeEventListener("pointermove", onMove);
            desk.removeEventListener("click", onDeskClick);
            window.removeEventListener("keydown", onKey);
            desk.style.cursor = "";
            host.innerHTML = "";
        };
    }, []);

    return <div ref={hostRef} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden />;
};

export default DeskCats;
