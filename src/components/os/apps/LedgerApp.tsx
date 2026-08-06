"use client";

import { Fragment, useState } from "react";
import { ledgerEntries } from "@/utils/os-data";
import { sfxClunk } from "@/utils/sound";
import { site } from "@/config/site";

const LedgerApp = () => {
    const [openId, setOpenId] = useState<string | null>(null);
    const [pressing, setPressing] = useState(false);

    const press = async () => {
        if (pressing) return;
        setPressing(true);
        sfxClunk();
        const { printLedger } = await import("@/utils/print");
        await printLedger();
        setPressing(false);
    };

    return (
        <>
            <div className="relative mb-3.5 border-b-[2.5px] pb-3.5" style={{ borderColor: "var(--lg-rule)" }}>
                <div className="lg-over flex justify-between text-[10.5px] uppercase tracking-[0.18em]" style={{ color: "var(--lg-dim)" }}>
                    <span>{site.established}</span>
                    <span>{site.volume}</span>
                </div>
                <h1
                    className="mt-1 font-extrabold leading-none tracking-[-0.04em]"
                    style={{ fontFamily: "var(--sans)", fontSize: "clamp(34px, 4.4vw, 54px)", color: "var(--lg-ink)" }}
                >
                    {site.brand}
                </h1>
                <p className="mt-1.5 text-[11.5px]" style={{ color: "var(--lg-dim)" }}>
                    {site.tagline}
                </p>
                <span className="lg-stamp">VERIFIED PAID</span>
            </div>

            <table className="lg-table">
                <thead>
                    <tr><th>Date</th><th>Entry</th><th>Result</th></tr>
                </thead>
                <tbody>
                    {ledgerEntries.map((e) => (
                        <Fragment key={e.id}>
                            <tr
                                className="lg-row"
                                onClick={() => setOpenId(openId === e.id ? null : e.id)}
                                aria-expanded={openId === e.id}
                            >
                                <td>{e.date}</td>
                                <td>{e.entry}</td>
                                <td className={e.tone === "live" ? "lg-live" : "lg-up"}>{e.result}</td>
                            </tr>
                            {openId === e.id && (
                                <tr className="lg-detail">
                                    <td colSpan={3}>
                                        <strong>{e.detail.heading}</strong>
                                        <ul>
                                            {e.detail.bullets.map((b, i) => <li key={i}>{b}</li>)}
                                        </ul>
                                        {e.detail.link && (
                                            <a href={e.detail.link.href} target="_blank" rel="noopener noreferrer">
                                                {e.detail.link.label} ↗
                                            </a>
                                        )}
                                    </td>
                                </tr>
                            )}
                        </Fragment>
                    ))}
                </tbody>
            </table>
            <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="text-[10.5px]" style={{ color: "var(--lg-dim)" }}>
                    Click an entry for the detail.
                </p>
                <button
                    onClick={press}
                    disabled={pressing}
                    title="Press the front page as a PNG"
                    className="cursor-pointer rounded border px-2.5 py-1 text-[10px] tracking-[0.14em] transition-colors hover:border-[var(--lg-stamp)] hover:text-[var(--lg-stamp)] disabled:opacity-50"
                    style={{ borderColor: "var(--lg-rule)", color: "var(--lg-dim)" }}
                >
                    {pressing ? "PRESSING…" : "PRINT ↧"}
                </button>
            </div>
        </>
    );
};

export default LedgerApp;
