"use client";

import { ReactNode, useRef } from "react";
import { motion } from "framer-motion";

export type WindowFrame = {
    left?: string;
    right?: string;
    top: string;
    width: string;
};

type WindowProps = {
    id: string;
    title: string;
    frame: WindowFrame;
    zIndex: number;
    onClose: () => void;
    onFocus: () => void;
    children: ReactNode;
    bodyClassName?: string;
};

const Window = ({ id, title, frame, zIndex, onClose, onFocus, children, bodyClassName }: WindowProps) => {
    const winRef = useRef<HTMLDivElement>(null);
    const drag = useRef({ active: false, ox: 0, oy: 0 });

    const onBarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("button")) return;
        const w = winRef.current;
        if (!w || !w.parentElement) return;
        const r = w.getBoundingClientRect();
        const p = w.parentElement.getBoundingClientRect();
        drag.current = { active: true, ox: e.clientX - r.left, oy: e.clientY - r.top };
        w.style.left = `${r.left - p.left}px`;
        w.style.top = `${r.top - p.top}px`;
        w.style.right = "auto";
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const onBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!drag.current.active) return;
        const w = winRef.current;
        if (!w || !w.parentElement) return;
        const p = w.parentElement.getBoundingClientRect();
        // Symmetric clamp: at least MIN_VISIBLE px of the window stays on the desk
        // on either side, and the title bar never escapes the top or bottom.
        const MIN_VISIBLE = 110;
        const minLeft = -(w.offsetWidth - MIN_VISIBLE);
        const maxLeft = p.width - MIN_VISIBLE;
        w.style.left = `${Math.max(minLeft, Math.min(e.clientX - p.left - drag.current.ox, maxLeft))}px`;
        w.style.top = `${Math.max(0, Math.min(e.clientY - p.top - drag.current.oy, p.height - 44))}px`;
    };

    const onBarPointerUp = () => {
        drag.current.active = false;
    };

    return (
        <motion.section
            ref={winRef}
            className="os-window"
            style={{ ...frame, zIndex }}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onPointerDown={onFocus}
            aria-label={title}
        >
            <div
                className="os-titlebar"
                onPointerDown={onBarPointerDown}
                onPointerMove={onBarPointerMove}
                onPointerUp={onBarPointerUp}
            >
                <button className="os-close" aria-label={`Close ${title}`} onClick={onClose} />
                <span className="flex-1 tracking-[0.04em]">{title}</span>
            </div>
            <div className={bodyClassName ?? "os-body"} data-window-body={id}>
                {children}
            </div>
        </motion.section>
    );
};

export default Window;
