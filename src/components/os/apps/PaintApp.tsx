"use client";

import { useEffect, useRef, useState } from "react";
import { sfxStamp } from "@/utils/sound";
import { award } from "@/utils/found";

/**
 * paint.app: a freehand canvas. Strokes draw at a fixed logical resolution,
 * pieces export as small transparent PNGs and hang on the guestbook wall
 * (same daily reset, same permanent archive).
 */

const W = 480;
const H = 360;
/* Pieces ship downscaled; the wall doesn't need print resolution. */
const EXPORT_W = 320;
const EXPORT_H = 240;
const ART_MAX = 100_000;
const SIZES = [3, 6, 12, 22];

/** Renders a wall piece. Ignores anything that isn't a PNG data URL. */
export const ArtThumb = ({ art }: { art: string }) => {
    if (!art.startsWith("data:image/png;base64,")) return null;
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src={art}
            alt="a visitor's painting"
            className="max-w-full rounded border"
            style={{ borderColor: "var(--line)", background: "var(--panel)", maxHeight: 140 }}
        />
    );
};

const inputClass =
    "w-full rounded-lg border px-3 py-2 text-[13px] outline-none transition-colors focus:border-[var(--accent)]";
const inputStyle = { background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" } as const;

const toolBtn = (active: boolean) => ({
    borderColor: active ? "var(--accent)" : "var(--line)",
    color: active ? "var(--accent)" : "var(--dim)",
});

const PaintApp = () => {
    const cvRef = useRef<HTMLCanvasElement>(null);
    const drawing = useRef(false);
    const last = useRef<{ x: number; y: number } | null>(null);
    const undoStack = useRef<ImageData[]>([]);
    const colorRef = useRef("#14213D");
    const sizeRef = useRef(6);
    const eraserRef = useRef(false);
    const [color, setColor] = useState("#14213D");
    const [size, setSize] = useState(6);
    const [eraser, setEraser] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [name, setName] = useState("");
    const [caption, setCaption] = useState("");
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

    useEffect(() => {
        const ctx = cvRef.current?.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, W, H);
    }, []);

    const ctx2 = () => cvRef.current?.getContext("2d") ?? null;

    const pos = (e: React.PointerEvent) => {
        const cv = cvRef.current!;
        const r = cv.getBoundingClientRect();
        return {
            x: ((e.clientX - r.left) / r.width) * W,
            y: ((e.clientY - r.top) / r.height) * H,
        };
    };

    const drawTo = (p: { x: number; y: number }) => {
        const ctx = ctx2();
        if (!ctx || !last.current) return;
        ctx.globalCompositeOperation = eraserRef.current ? "destination-out" : "source-over";
        ctx.strokeStyle = colorRef.current;
        ctx.lineWidth = eraserRef.current ? sizeRef.current * 2 : sizeRef.current;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(last.current.x, last.current.y);
        ctx.lineTo(p.x + 0.01, p.y + 0.01);
        ctx.stroke();
        last.current = p;
    };

    const snapshot = () => {
        const ctx = ctx2();
        if (!ctx) return;
        undoStack.current.push(ctx.getImageData(0, 0, W, H));
        if (undoStack.current.length > 12) undoStack.current.shift();
    };

    const undo = () => {
        const ctx = ctx2();
        const prev = undoStack.current.pop();
        if (!ctx || !prev) return;
        ctx.putImageData(prev, 0, 0);
        setMsg(null);
    };

    const clearAll = () => {
        const ctx = ctx2();
        if (!ctx) return;
        snapshot();
        ctx.clearRect(0, 0, W, H);
        setDirty(false);
        setMsg(null);
    };

    const pickColor = (c: string) => {
        colorRef.current = c;
        setColor(c);
        eraserRef.current = false;
        setEraser(false);
    };

    const pickSize = (s: number) => {
        sizeRef.current = s;
        setSize(s);
    };

    const toggleEraser = () => {
        eraserRef.current = !eraserRef.current;
        setEraser(eraserRef.current);
    };

    const hang = async (e: React.FormEvent) => {
        e.preventDefault();
        if (busy) return;
        const cv = cvRef.current;
        if (!cv || !dirty) {
            setMsg({ text: "paint something first.", ok: false });
            return;
        }
        const out = document.createElement("canvas");
        out.width = EXPORT_W;
        out.height = EXPORT_H;
        const octx = out.getContext("2d");
        if (!octx) return;
        octx.drawImage(cv, 0, 0, EXPORT_W, EXPORT_H);
        const art = out.toDataURL("image/png");
        if (art.length > ART_MAX) {
            setMsg({ text: "too dense for the wall. simplify a little.", ok: false });
            return;
        }
        setBusy(true);
        setMsg(null);
        try {
            const r = await fetch("/api/guestbook", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, note: caption, art }),
            });
            const data = await r.json();
            if (!r.ok) {
                setMsg({ text: data.error ?? "that didn't post. try again.", ok: false });
            } else {
                sfxStamp();
                award("paint");
                setMsg({ text: "hung. it's on the wall in guestbook.app.", ok: true });
                const ctx = ctx2();
                if (ctx) ctx.clearRect(0, 0, W, H);
                undoStack.current = [];
                setDirty(false);
                setCaption("");
            }
        } catch {
            setMsg({ text: "the wall is unreachable.", ok: false });
        }
        setBusy(false);
    };

    return (
        <>
            <p className="mb-2.5 text-[11.5px] leading-relaxed" style={{ color: "var(--faint)" }}>
                a small canvas. what you hang goes on the guestbook wall until midnight,
                and into the archive for good.
            </p>
            <div className="mb-2 flex flex-wrap items-center gap-2">
                <input
                    type="color"
                    value={color}
                    onChange={(e) => pickColor(e.target.value)}
                    aria-label="Brush color"
                    title="brush color"
                    className="h-[26px] w-[36px] cursor-pointer rounded border"
                    style={{ borderColor: "var(--line)", background: "var(--panel)", padding: 2 }}
                />
                {SIZES.map((s) => (
                    <button
                        key={s}
                        onClick={() => pickSize(s)}
                        aria-label={`brush size ${s}`}
                        className="grid h-[26px] w-[26px] cursor-pointer place-items-center rounded border"
                        style={toolBtn(size === s)}
                    >
                        <span
                            className="rounded-full"
                            style={{
                                width: Math.min(s, 16),
                                height: Math.min(s, 16),
                                background: "currentColor",
                            }}
                        />
                    </button>
                ))}
                <button
                    onClick={toggleEraser}
                    className="cursor-pointer rounded border px-2 py-1 text-[10.5px] tracking-[0.06em]"
                    style={toolBtn(eraser)}
                >
                    Eraser
                </button>
                <span className="flex-1" />
                <button
                    onClick={undo}
                    className="cursor-pointer rounded border px-2 py-1 text-[10.5px] tracking-[0.06em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    style={{ borderColor: "var(--line)", color: "var(--dim)" }}
                >
                    Undo
                </button>
                <button
                    onClick={clearAll}
                    className="cursor-pointer rounded border px-2 py-1 text-[10.5px] tracking-[0.06em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    style={{ borderColor: "var(--line)", color: "var(--dim)" }}
                >
                    Clear
                </button>
            </div>
            <canvas
                ref={cvRef}
                width={W}
                height={H}
                className="w-full rounded border"
                style={{
                    borderColor: "var(--line)",
                    background: "var(--panel)",
                    touchAction: "none",
                    cursor: "crosshair",
                }}
                onPointerDown={(e) => {
                    drawing.current = true;
                    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
                    snapshot();
                    last.current = pos(e);
                    drawTo(pos(e));
                    setDirty(true);
                    setMsg(null);
                }}
                onPointerMove={(e) => {
                    if (drawing.current) drawTo(pos(e));
                }}
                onPointerUp={() => { drawing.current = false; last.current = null; }}
                onPointerCancel={() => { drawing.current = false; last.current = null; }}
                aria-label="Drawing canvas"
            />

            <form onSubmit={hang} className="mt-3 space-y-2.5">
                {msg && (
                    <div
                        className="rounded-lg border px-3 py-2 text-[12.5px]"
                        style={msg.ok
                            ? { borderColor: "var(--up)", color: "var(--up)" }
                            : { borderColor: "var(--accent)", color: "var(--accent)" }}
                    >
                        {msg.text}
                    </div>
                )}
                <input
                    type="text" required maxLength={32} value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or handle" aria-label="Your name"
                    className={inputClass} style={inputStyle}
                />
                <input
                    type="text" maxLength={80} value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Caption (optional)" aria-label="Caption"
                    className={inputClass} style={inputStyle}
                />
                <button
                    type="submit"
                    disabled={busy}
                    className="cursor-pointer rounded-lg border px-4 py-2 text-xs tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)] disabled:opacity-50"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                >
                    {busy ? "Hanging..." : "Hang it on the wall"}
                </button>
            </form>
        </>
    );
};

export default PaintApp;
