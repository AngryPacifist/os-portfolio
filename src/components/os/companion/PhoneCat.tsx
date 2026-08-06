"use client";

/**
 * Optional phone-dock companion (the mobile counterpart to DeskCats). One
 * resident sits on the dock; a random pick per visit. UNMOUNTED by default;
 * enable it by rendering <PhoneCat /> in components/os/Phone.tsx and drawing
 * real sprites in companion/sprites.ts.
 */

import { useEffect, useRef } from "react";
import {
    BASKET_FRAMES, BASKET_PALETTE, CREATURE_A_PALETTE, CREATURE_B_PALETTE,
    CREATURE_FRAMES,
} from "./sprites";
import { sfxPurr } from "@/utils/sound";
import { award } from "@/utils/found";

const SCALE = 2;

type Resident = "a" | "b" | "basket";

/** One resident on top of the phone dock; which one is luck of the visit.
    Creature A purrs when petted, Creature B gets up and walks off when touched,
    the basket just breathes. */
const PhoneCat = () => {
    const cvRef = useRef<HTMLCanvasElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const apiRef = useRef<{ who: Resident; walkOff: () => void } | null>(null);

    useEffect(() => {
        const cv = cvRef.current;
        if (!cv) return;
        const roll = Math.random();
        const who: Resident = roll < 0.4 ? "a" : roll < 0.8 ? "b" : "basket";
        let frames = who === "a" ? CREATURE_FRAMES.sleep
            : who === "b" ? CREATURE_FRAMES.sleep : BASKET_FRAMES;
        const pal = who === "a" ? CREATURE_A_PALETTE
            : who === "b" ? CREATURE_B_PALETTE : BASKET_PALETTE;
        const size = (grid: string[]) => ({
            w: Math.max(...grid.map((r) => r.length)) * SCALE,
            h: grid.length * SCALE,
        });
        const ctx = cv.getContext("2d");
        if (!ctx) return;
        let ix = 0;
        /* Sprites natively face left; flip when it walks off to the right. */
        let flip = false;
        const draw = () => {
            const { w, h } = size(frames[ix]);
            if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
            ctx.clearRect(0, 0, w, h);
            ctx.save();
            if (flip) {
                ctx.translate(w, 0);
                ctx.scale(-1, 1);
            }
            frames[ix].forEach((row, y) => {
                for (let x = 0; x < row.length; x++) {
                    const col = pal[row[x]];
                    if (!col) continue;
                    ctx.fillStyle = col;
                    ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
                }
            });
            ctx.restore();
        };
        draw();

        let breath: ReturnType<typeof setInterval> | null = null;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!reduced) {
            breath = setInterval(() => {
                ix = (ix + 1) % frames.length;
                draw();
            }, who === "basket" ? 1150 : 950);
        }

        /* Creature B's exit: wake into a walk cycle and slide off the dock edge. */
        const walkOff = () => {
            const wrap = wrapRef.current;
            if (!wrap || who !== "b") return;
            if (breath) clearInterval(breath);
            frames = CREATURE_FRAMES.walk;
            ix = 0;
            flip = true;
            draw();
            breath = reduced ? null : setInterval(() => {
                ix = (ix + 1) % frames.length;
                draw();
            }, 240);
            wrap.style.pointerEvents = "none";
            wrap.style.transition = "transform 0.9s linear, opacity 0.35s ease-in 0.55s";
            wrap.style.transform = "translateX(120px)";
            wrap.style.opacity = "0";
            setTimeout(() => {
                if (breath) clearInterval(breath);
                wrap.style.visibility = "hidden";
            }, 950);
        };
        apiRef.current = { who, walkOff };

        return () => {
            if (breath) clearInterval(breath);
        };
    }, []);

    const pet = () => {
        const wrap = wrapRef.current;
        const api = apiRef.current;
        if (!wrap || !api) return;
        if (api.who === "b") {
            /* No purr. It was asleep and you touched it. */
            api.walkOff();
            award("spook-critterB");
            return;
        }
        if (api.who === "a") {
            sfxPurr();
            award("pet-critterA");
        } else {
            award("basket");
        }
        const s = document.createElement("span");
        s.className = "cat-heart";
        s.style.left = "50%";
        s.style.top = "-8px";
        wrap.appendChild(s);
        s.textContent = "♥";
        setTimeout(() => s.remove(), 900);
    };

    return (
        <div className="mx-auto -mb-[5px] flex w-full max-w-[320px] justify-end pr-7">
            <div ref={wrapRef} className="relative" onClick={pet} role="presentation">
                <canvas ref={cvRef} className="block" />
            </div>
        </div>
    );
};

export default PhoneCat;
