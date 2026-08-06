"use client";

import { Fragment, useMemo, useState } from "react";
import { resolveWriting } from "@/utils/os-data";
import { site } from "@/config/site";
import type { FeedItem } from "@/utils/substack";

const WritingApp = ({ feed = [] }: { feed?: FeedItem[] }) => {
    const entries = useMemo(() => resolveWriting(feed), [feed]);
    const [selected, setSelected] = useState<number | null>(null);
    const [renderMode, setRenderMode] = useState(true);

    return (
        <>
            {entries.map((w, i) => (
                <Fragment key={w.title}>
                    <button
                        onClick={() => setSelected(selected === i ? null : i)}
                        className="flex w-full cursor-pointer items-baseline justify-between gap-3.5 border-b py-[9px] text-left text-[13px] transition-colors hover:text-[var(--ink)]"
                        style={{ borderColor: "var(--line)", color: selected === i ? "var(--ink)" : undefined }}
                        aria-expanded={selected === i}
                    >
                        <span>{w.title}</span>
                        <span className="whitespace-nowrap tabular-nums" style={{ color: "var(--faint)" }}>{w.note}</span>
                    </button>
                    {selected === i && (
                        <div className="my-2.5 overflow-hidden rounded-[9px] border" style={{ borderColor: "var(--line)" }}>
                            <div className="flex items-center justify-between px-3 py-[7px] text-[11px]"
                                style={{ background: "var(--panel)", color: "var(--dim)" }}>
                                <span>{w.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.md</span>
                                <button
                                    onClick={() => setRenderMode(!renderMode)}
                                    className="cursor-pointer rounded-md border px-2.5 py-[3px] text-[10.5px] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                                    style={{ borderColor: "var(--line)" }}
                                >
                                    src ⇄ render
                                </button>
                            </div>
                            {renderMode ? (
                                <div className="px-4 py-3.5" style={{ fontFamily: "var(--serif)", fontSize: 14.5, lineHeight: 1.8 }}>
                                    <strong>{w.title}</strong>
                                    <br />
                                    <em style={{ color: "var(--dim)" }}>{w.sub}</em>
                                    {w.isQuote ? (
                                        <blockquote
                                            className="mt-2.5 border-l-2 pl-3 italic"
                                            style={{ borderColor: "var(--accent)" }}
                                        >
                                            &ldquo;{w.excerpt}&rdquo;
                                        </blockquote>
                                    ) : (
                                        <p className="mt-2">{w.excerpt}</p>
                                    )}
                                    <a className="mt-2 inline-block text-[13px]" href={w.href} target="_blank" rel="noopener noreferrer">
                                        Continue on Substack →
                                    </a>
                                </div>
                            ) : (
                                <div className="px-4 py-3.5 text-[12.5px] leading-[1.9]">
                                    <span style={{ color: "#8FA1B3" }}>##</span> {w.title}
                                    <br />
                                    <span style={{ color: "var(--up)" }}>&quot;{w.sub}&quot;</span>
                                    <br />
                                    <span style={{ color: "#8FA1B3" }}>year:</span> {w.year} · {w.note}
                                    <br />
                                    <span style={{ color: "#8FA1B3" }}>excerpt:</span> {w.excerpt}
                                    <br />
                                    <a href={w.href} target="_blank" rel="noopener noreferrer">→ {w.href}</a>
                                </div>
                            )}
                        </div>
                    )}
                </Fragment>
            ))}

            <a
                className="mt-4 inline-block text-[12.5px]"
                href={`${site.substackUrl}/archive`}
                target="_blank"
                rel="noopener noreferrer"
            >
                Full archive on Substack →
            </a>
        </>
    );
};

export default WritingApp;
