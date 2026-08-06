"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, ValidationError } from "@formspree/react";
import { socials } from "@/utils/os-data";
import { site } from "@/config/site";
import { sfxStamp, sfxWind } from "@/utils/sound";
import { useWalkman } from "../Walkman";
import { award } from "@/utils/found";
import { ArtThumb } from "./PaintApp";

const inputClass =
    "w-full rounded-lg border px-3 py-2 text-[13px] outline-none transition-colors focus:border-[var(--accent)]";
const inputStyle = { background: "var(--panel)", borderColor: "var(--line)", color: "var(--ink)" } as const;

/* Formspree project id. Inlined at build time; an unset value means the mail
   paths simply don't render, so a fork never posts into someone else's inbox. */
const FORMSPREE_ID = process.env.NEXT_PUBLIC_FORMSPREE_ID ?? "";

const emailHref = socials.find((s) => s.label === "email")?.href;

/** Shown wherever a Formspree-backed form would be, when no id is configured. */
const MailUnavailable = ({ what }: { what: string }) => (
    <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--faint)" }}>
        {what} needs a Formspree project id in <code>NEXT_PUBLIC_FORMSPREE_ID</code>.
        {emailHref && (
            <>
                {" "}In the meantime, <a href={emailHref}>email works</a>.
            </>
        )}
    </p>
);

const ContactForm = () => {
    const [state, handleSubmit] = useForm(FORMSPREE_ID);
    const formRef = useRef<HTMLFormElement>(null);
    const [sent, setSent] = useState(false);

    useEffect(() => {
        if (state.succeeded) {
            setSent(true);
            sfxStamp();
            award("stamp");
            formRef.current?.reset();
            const t = setTimeout(() => setSent(false), 5500);
            return () => clearTimeout(t);
        }
    }, [state.succeeded]);

    return (
        <form ref={formRef} onSubmit={handleSubmit} className="relative space-y-2.5">
            {sent && (
                <>
                    <span className="stamp-received" aria-hidden>
                        RECEIVED
                        <small>
                            {new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" }).toUpperCase()}
                        </small>
                    </span>
                    <div className="rounded-lg border px-3 py-2 text-[12.5px]"
                        style={{ borderColor: "var(--up)", color: "var(--up)" }}>
                        Message sent.
                    </div>
                </>
            )}
            <input type="text" name="name" required placeholder="Your name" aria-label="Your name" className={inputClass} style={inputStyle} />
            <input type="email" name="email" required placeholder="Your email" aria-label="Your email" className={inputClass} style={inputStyle} />
            <ValidationError prefix="Email" field="email" errors={state.errors} />
            <textarea name="message" rows={3} required placeholder="Your message" aria-label="Your message" className={`${inputClass} resize-none`} style={inputStyle} />
            <ValidationError prefix="Message" field="message" errors={state.errors} />
            <button
                type="submit"
                disabled={state.submitting}
                className="cursor-pointer rounded-lg border px-4 py-2 text-xs tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)] disabled:opacity-50"
                style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
            >
                {state.submitting ? "Sending..." : "Send message"}
            </button>
        </form>
    );
};

export const ContactApp = () => (
    <>
        {socials.map((s) => (
            <div key={s.label} className="flex gap-3 border-b py-2 text-[13px]" style={{ borderColor: "var(--line)" }}>
                <span className="w-[84px] flex-none" style={{ color: "var(--faint)" }}>{s.label}</span>
                <a href={s.href} target="_blank" rel="noopener noreferrer">{s.value}</a>
            </div>
        ))}
        <div className="flex gap-3 border-b py-2 text-[13px]" style={{ borderColor: "var(--line)" }}>
            <span className="w-[84px] flex-none" style={{ color: "var(--faint)" }}>base</span>
            <span>{site.base}</span>
        </div>

        <div className="mt-4">
            {FORMSPREE_ID ? <ContactForm /> : <MailUnavailable what="The message form" />}
        </div>
    </>
);

type WallNote = { name: string; note: string; ts: number; art?: string };

const noteTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

/* Song chips: a YouTube link in a note becomes a playable pick for the deck. */
const YT_ID = /(?:youtu\.be\/|youtube\.com\/(?:watch\?[^\s]*v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/;
const YT_URL = /(https?:\/\/)?(www\.|music\.)?(youtube\.com|youtu\.be)\/\S+/i;

type TrackMeta = { title: string | null; author: string };
const trackCache = new Map<string, Promise<TrackMeta | null>>();
const trackMeta = (id: string) => {
    let p = trackCache.get(id);
    if (!p) {
        p = fetch(`/api/track?id=${id}`)
            .then((r) => (r.ok ? (r.json() as Promise<TrackMeta>) : null))
            .catch(() => null);
        trackCache.set(id, p);
    }
    return p;
};

const SongChip = ({ id, from }: { id: string; from: string }) => {
    const wm = useWalkman();
    const [meta, setMeta] = useState<TrackMeta | null>(null);

    useEffect(() => {
        let alive = true;
        trackMeta(id).then((m) => {
            if (alive) setMeta(m);
        });
        return () => { alive = false; };
    }, [id]);

    return (
        <button
            onClick={() => {
                sfxWind();
                wm.playExternal(id, meta?.title ?? "a pick from the wall", meta?.author || `${from}'s pick`);
            }}
            className="mt-1.5 flex max-w-full cursor-pointer items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            style={{ borderColor: "var(--line)", color: "var(--dim)" }}
            title="Play on the walkman"
        >
            <span aria-hidden>♪</span>
            <span className="truncate">{meta?.title ?? "play this track"}</span>
            <span aria-hidden>▶</span>
        </button>
    );
};

/** Fallback when the wall backend isn't configured: moderated Formspree flow. */
const ModeratedGuestbook = () => {
    const [state, handleSubmit] = useForm(FORMSPREE_ID);
    const formRef = useRef<HTMLFormElement>(null);
    const [signed, setSigned] = useState(false);

    useEffect(() => {
        if (state.succeeded) {
            setSigned(true);
            sfxStamp();
            award("sign");
            formRef.current?.reset();
        }
    }, [state.succeeded]);

    return (
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-2.5">
            <p className="text-[12.5px]" style={{ color: "var(--faint)" }}>
                No notes on the wall yet. Be the first: notes land in a moderated inbox and appear
                after approval.
            </p>
            <input type="hidden" name="formType" value="guestbook" />
            {signed && (
                <div className="rounded-lg border px-3 py-2 text-[12.5px]"
                    style={{ borderColor: "var(--up)", color: "var(--up)" }}>
                    Signed. Your note is pending review.
                </div>
            )}
            <input type="text" name="name" required placeholder="Your name or handle" aria-label="Your name" className={inputClass} style={inputStyle} />
            <textarea name="message" rows={3} required placeholder="Leave a note…" aria-label="Leave a note" className={`${inputClass} resize-none`} style={inputStyle} />
            <ValidationError prefix="Message" field="message" errors={state.errors} />
            <button
                type="submit"
                disabled={state.submitting}
                className="cursor-pointer rounded-lg border px-4 py-2 text-xs tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)] disabled:opacity-50"
                style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
            >
                {state.submitting ? "Signing..." : "Sign the guestbook"}
            </button>
        </form>
    );
};

export const GuestbookApp = () => {
    const [mode, setMode] = useState<"loading" | "wall" | "fallback">("loading");
    const [notes, setNotes] = useState<WallNote[]>([]);
    const [name, setName] = useState("");
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch("/api/guestbook")
            .then(async (r) => {
                if (!r.ok) throw new Error();
                setNotes((await r.json()).notes ?? []);
                setMode("wall");
            })
            .catch(() => setMode("fallback"));
    }, []);

    if (mode === "loading") {
        return <p className="text-[12.5px]" style={{ color: "var(--faint)" }}>Loading the wall…</p>;
    }
    if (mode === "fallback") {
        return FORMSPREE_ID
            ? <ModeratedGuestbook />
            : <MailUnavailable what="The guestbook's moderated fallback" />;
    }

    const sign = async (e: React.FormEvent) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
            const r = await fetch("/api/guestbook", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, note }),
            });
            const data = await r.json();
            if (!r.ok) {
                setError(data.error ?? "That didn't post. Try again.");
            } else {
                setNotes((prev) => [data.note, ...prev]);
                setNote("");
                sfxStamp();
                award("sign");
            }
        } catch {
            setError("That didn't post. Try again.");
        }
        setBusy(false);
    };

    return (
        <>
            <p className="mb-3 text-[11px] leading-relaxed" style={{ color: "var(--faint)" }}>
                Notes post instantly. The wall resets at midnight (Nigerian time); every note is
                archived.
            </p>
            {notes.length === 0 ? (
                <p className="mb-4 text-[12.5px]" style={{ color: "var(--faint)" }}>
                    Nothing on the wall today. Start it.
                </p>
            ) : (
                <>
                <div
                    className="flex items-baseline justify-between pb-1 text-[10px] tracking-[0.16em]"
                    style={{ color: "var(--faint)" }}
                >
                    <span>THE WALL</span>
                    <span>{notes.length} today</span>
                </div>
                <div className="mb-4 max-h-[420px] min-h-0 flex-1 overflow-auto border-y" style={{ borderColor: "var(--line)" }}>
                    {notes.map((n, i) => {
                        const videoId = n.note.match(YT_ID)?.[1] ?? null;
                        const text = videoId ? n.note.replace(YT_URL, "").trim() : n.note;
                        return (
                            <div key={`${n.ts}-${i}`} className="border-b py-2.5" style={{ borderColor: "var(--line)" }}>
                                {n.art && (
                                    <div className="mb-1.5">
                                        <ArtThumb art={n.art} />
                                    </div>
                                )}
                                {text && (
                                    <p className="break-words text-[13px]" style={{ color: "var(--ink)" }}>{text}</p>
                                )}
                                {videoId && <SongChip id={videoId} from={n.name} />}
                                <p className="mt-1 text-[11px]" style={{ color: "var(--faint)" }}>
                                    {n.name} · {noteTime(n.ts)}
                                </p>
                            </div>
                        );
                    })}
                </div>
                </>
            )}
            <form onSubmit={sign} className="space-y-2.5">
                {error && (
                    <div className="rounded-lg border px-3 py-2 text-[12.5px]"
                        style={{ borderColor: "var(--accent)", color: "var(--accent)" }}>
                        {error}
                    </div>
                )}
                <input
                    type="text" required maxLength={32} value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name or handle" aria-label="Your name"
                    className={inputClass} style={inputStyle}
                />
                <textarea
                    rows={3} required maxLength={240} value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Leave a note…" aria-label="Leave a note"
                    className={`${inputClass} resize-none`} style={inputStyle}
                />
                <button
                    type="submit"
                    disabled={busy}
                    className="cursor-pointer rounded-lg border px-4 py-2 text-xs tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)] disabled:opacity-50"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                >
                    {busy ? "Posting..." : "Post to the wall"}
                </button>
            </form>
        </>
    );
};
