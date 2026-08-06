"use client";

import { AnimatePresence, motion } from "framer-motion";
import { MachineIcon } from "./icons";
import { site } from "@/config/site";

type WelcomeToastProps = {
    show: boolean;
    onOpenLedger: () => void;
    onDismiss: () => void;
};

/** OS-style notification after boot: one nudge toward the receipts. */
const WelcomeToast = ({ show, onOpenLedger, onDismiss }: WelcomeToastProps) => (
    <AnimatePresence>
        {show && (
            <motion.aside
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="absolute right-4 top-3 z-[70] w-[288px] rounded-[10px] border p-3"
                style={{
                    background: "var(--chrome)",
                    borderColor: "var(--line)",
                    boxShadow: "0 18px 44px rgba(10, 16, 34, 0.18)",
                }}
                role="status"
                aria-label="Welcome note"
            >
                <div
                    className="flex items-center justify-between text-[10.5px] tracking-[0.14em] [&_svg]:h-[13px] [&_svg]:w-[13px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-width:1.5]"
                    style={{ color: "var(--dim)" }}
                >
                    <span className="flex items-center gap-1.5" style={{ color: "var(--accent)" }}>
                        <MachineIcon /> {site.os}
                    </span>
                    <span>now</span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-relaxed" style={{ color: "var(--body-ink)" }}>
                    new here? the receipts are in ledger.app
                </p>
                <div className="mt-2.5 flex gap-2">
                    <button
                        onClick={onOpenLedger}
                        className="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)]"
                        style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                    >
                        open the ledger
                    </button>
                    <button
                        onClick={onDismiss}
                        className="cursor-pointer rounded-md border px-2.5 py-1 text-[11px] transition-colors hover:text-[var(--ink)]"
                        style={{ borderColor: "var(--line)", color: "var(--dim)" }}
                    >
                        dismiss
                    </button>
                </div>
            </motion.aside>
        )}
    </AnimatePresence>
);

export default WelcomeToast;
