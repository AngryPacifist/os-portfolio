"use client";

import { useEffect, useRef, useState } from "react";
import { award } from "@/utils/found";

const IDLE_MS = 75_000;

/**
 * Idle easter egg: after 75s without input the screen goes dark; moving the
 * mouse wipes the avatar into view with a fluid trail, and a click or any key
 * wakes the OS.
 */
const Screensaver = () => {
    const [active, setActive] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const trail = useRef<{ x: number; y: number; age: number; size: number }[]>([]);
    const mouse = useRef({ x: -1000, y: -1000 });
    const raf = useRef(0);

    // Idle detection
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const arm = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                setActive(true);
                award("screensaver");
            }, IDLE_MS);
        };
        const events: (keyof WindowEventMap)[] = ["pointermove", "pointerdown", "keydown", "wheel"];
        events.forEach((e) => window.addEventListener(e, arm, { passive: true }));
        arm();
        return () => {
            clearTimeout(timer);
            events.forEach((e) => window.removeEventListener(e, arm));
        };
    }, []);

    // Wake handlers + paint loop while active
    useEffect(() => {
        if (!active) return;

        const wake = () => {
            setActive(false);
            trail.current = [];
            mouse.current = { x: -1000, y: -1000 };
        };
        // A still tap/click wakes; a drag wipes. Track travel between down and up.
        let downAt: { x: number; y: number } | null = null;
        const onDown = (e: PointerEvent) => { downAt = { x: e.clientX, y: e.clientY }; };
        const onUp = (e: PointerEvent) => {
            if (!downAt) return;
            const travel = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
            downAt = null;
            if (travel < 12) wake();
        };
        window.addEventListener("pointerdown", onDown);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("keydown", wake);

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return () => {
            window.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("keydown", wake);
        };
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const img = new Image();
        img.src = "/assets/avatar.png";

        let last = performance.now();
        const paint = (now: number) => {
            const dt = (now - last) / 16.67;
            last = now;
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (img.complete && img.naturalWidth > 0) {
                if (mouse.current.x > 0) {
                    trail.current.push({
                        x: mouse.current.x,
                        y: mouse.current.y,
                        age: 0,
                        size: 60 + Math.random() * 40,
                    });
                }
                trail.current = trail.current.filter((p) => {
                    p.age += dt * 0.015;
                    return p.age < 1;
                });

                if (trail.current.length > 0) {
                    const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
                    const w = img.width * scale;
                    const h = img.height * scale;
                    ctx.save();
                    ctx.beginPath();
                    trail.current.forEach((p) => {
                        const radius = p.size * (1 + p.age * 0.3);
                        for (let i = 0; i <= 12; i++) {
                            const angle = (i / 12) * Math.PI * 2;
                            const r = radius + Math.sin(angle * 3 + p.age * 5) * 8;
                            const x = p.x + Math.cos(angle) * r;
                            const y = p.y + Math.sin(angle) * r;
                            if (i === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.closePath();
                    });
                    ctx.clip();
                    ctx.globalAlpha = 1 - trail.current.reduce((m, p) => Math.max(m, p.age), 0) * 0.3;
                    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
                    ctx.restore();
                }
            }
            raf.current = requestAnimationFrame(paint);
        };
        raf.current = requestAnimationFrame(paint);

        return () => {
            cancelAnimationFrame(raf.current);
            window.removeEventListener("pointerdown", onDown);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("keydown", wake);
        };
    }, [active]);

    if (!active) return null;

    return (
        <div
            className="fixed inset-0 z-[90] bg-[#0C0B09]"
            style={{ touchAction: "none" }}
            onPointerMove={(e) => { mouse.current = { x: e.clientX, y: e.clientY }; }}
            onPointerLeave={() => { mouse.current = { x: -1000, y: -1000 }; }}
        >
            <canvas ref={canvasRef} className="h-full w-full" />
            <p className="pointer-events-none absolute bottom-8 left-1/2 w-full -translate-x-1/2 text-center text-[11px] tracking-[0.2em] text-[#6E685E]">
                MOVE TO WIPE · TAP TO WAKE
            </p>
        </div>
    );
};

export default Screensaver;
