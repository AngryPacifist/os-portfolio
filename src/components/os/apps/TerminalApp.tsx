"use client";

import { useEffect, useRef, useState } from "react";
import { ledgerEntries, writingEntries } from "@/utils/os-data";
import { useWalkman } from "../Walkman";
import { sfxChain } from "@/utils/sound";
import { FOUND_LIST, award, getFound } from "@/utils/found";
import { TERMINAL_FILES as FILES, TERMINAL_OPENABLE as OPENABLE } from "./manifest";
import { site } from "@/config/site";

type Line = { text: string; tone?: "in" | "gold" | "dim" };

const PROMPT = `visitor@${site.brand.toLowerCase()}-os:~$`;

const COMMANDS = [
    "help", "whoami", "whois", "ls", "cat", "open", "git", "neofetch",
    "play", "pause", "next", "fortune", "theme", "guestbook", "ping",
    "date", "echo", "pwd", "history", "clear", "exit", "sudo", "vim", "print",
];

/* A hidden file: ls -la reveals it, cat prints it. Put something that matters
   to you here, or leave it as a small easter egg. */
const SECRET = [
    { text: '"Somewhere, something incredible is waiting to be known."', tone: "gold" as const },
    { text: "", tone: "gold" as const },
    { text: "replace .secret with a line that means something to you.", tone: "dim" as const },
];

const NEOFETCH = [
    `  +--------+      ${site.os} · vol. I`,
    `  |  ####  |      host: ${site.domain}`,
    "  |  ####  |      user: you",
    "  +--------+      uptime: since 2024",
    "                  shell: bash(ful)",
    "                  packages: a few shipped",
    "                  theme: default",
    "                  made with: coffee",
];

const TerminalApp = ({ onOpen }: { onOpen?: (id: string) => void }) => {
    const wm = useWalkman();
    const [lines, setLines] = useState<Line[]>([
        { text: `${site.os} terminal. type 'help' to look around.`, tone: "dim" },
    ]);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<string[]>([]);
    const [histIx, setHistIx] = useState(-1);
    const [vimSince, setVimSince] = useState<number | null>(null);
    const [vimTries, setVimTries] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = scrollRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [lines]);

    const print = (out: (string | Line)[]) => {
        setLines((prev) => [
            ...prev.slice(-180),
            ...out.map((l) => (typeof l === "string" ? { text: l } : l)),
        ]);
    };

    const run = (raw: string) => {
        const cmd = raw.trim();

        if (vimSince !== null) {
            print([{ text: `~ ${cmd}`, tone: "dim" }]);
            if (cmd === ":q" || cmd === ":q!" || cmd === ":wq") {
                const secs = Math.round((Date.now() - vimSince) / 1000);
                setVimSince(null);
                setVimTries(0);
                print([`you escaped vim in ${secs}s. respectable.`]);
                award("vim");
            } else {
                setVimTries((t) => t + 1);
                if (vimTries >= 2) print([{ text: "(psst: :q)", tone: "dim" }]);
            }
            return;
        }

        print([{ text: `${PROMPT} ${cmd}`, tone: "in" }]);
        if (!cmd) return;
        const [head, ...rest] = cmd.split(/\s+/);
        const arg = rest.join(" ");

        switch (head) {
            case "help":
                print([
                    "available commands:",
                    "  ls [-la]          list files",
                    "  cat <file>        read a file",
                    "  open <app>        launch an app",
                    "  git log           the receipts",
                    "  git status        what's cooking",
                    "  neofetch          about this machine",
                    "  fortune           a line from the essays",
                    "  play / pause      drive the walkman",
                    "  next              skip a track",
                    "  theme day|night   the lights",
                    "  guestbook <msg>   sign the wall",
                    "  whoami / whois    identity",
                    "  ping <host>       check a pulse",
                    "  date / echo / pwd / history / clear / exit",
                    { text: "some things aren't listed.", tone: "dim" },
                ]);
                break;
            case "whoami":
                print([`${site.handle}.`]);
                break;
            case "whois":
                print([
                    `${site.brand} — the machine you're looking at.`,
                    { text: '"make something, then make it better."', tone: "gold" },
                ]);
                break;
            case "ls":
                if (arg === "-la" || arg === "-a" || arg === "-al") {
                    print([FILES.join("  "), ".secret"]);
                } else {
                    print([FILES.join("  ")]);
                }
                break;
            case "cat":
                if (!arg) print(["which one? we have several."]);
                else if (arg === ".secret" || arg === "secret") {
                    print(SECRET);
                    award("secret");
                }
                else if (arg === "found.log") {
                    const map = getFound();
                    const n = FOUND_LIST.filter((f) => map[f.id]).length;
                    print([
                        ...FOUND_LIST.map((f) => (map[f.id] ? `[x] ${f.title}` : "[ ] ???")),
                        {
                            text: n === FOUND_LIST.length
                                ? "nothing left to find."
                                : `${n}/${FOUND_LIST.length}. the rest are out there.`,
                            tone: "dim",
                        },
                    ]);
                }
                else if (arg === "about.txt") {
                    print([
                        `${site.name}. ${site.roleLine}.`,
                        "this is the short version. open about.txt for the rest.",
                    ]);
                } else if (OPENABLE[arg]) {
                    print([`binary file. open it like a normal person: open ${arg}`]);
                } else {
                    print([`cat: ${arg}: no such file`]);
                }
                break;
            case "open": {
                if (!arg) { print(["usage: open <app>"]); break; }
                const id = OPENABLE[arg];
                if (id) {
                    onOpen?.(id);
                    print([`opening ${arg} ...`]);
                } else {
                    print([`open: ${arg}: not on this machine`]);
                }
                break;
            }
            case "git":
                if (arg === "log") {
                    print([
                        { text: "the ledger is the commit history:", tone: "dim" },
                        ...ledgerEntries.map((e) => `* ${e.date.padEnd(9)} ${e.entry}  [${e.result}]`),
                    ]);
                } else if (arg === "status") {
                    print([
                        "on branch main",
                        "currently building: something",
                        "nothing is ever 'up to date'.",
                    ]);
                } else {
                    print(["this repo is receipts-only. try: git log, git status"]);
                }
                break;
            case "neofetch":
                print(NEOFETCH.map((t) => ({ text: t, tone: "gold" as const })));
                break;
            case "play":
                wm.toggle();
                print([wm.track ? `deck: ${wm.track.title} — ${wm.track.artist}` : "deck: spinning up..."]);
                break;
            case "pause":
                wm.toggle();
                print(["deck paused."]);
                break;
            case "next":
                wm.next();
                print(["fast-forwarding..."]);
                break;
            case "fortune": {
                const quoted = writingEntries.filter((w) => w.quote);
                const pick = quoted[Math.floor(Math.random() * quoted.length)];
                print([
                    { text: `"${pick.quote}"`, tone: "gold" },
                    { text: `— ${pick.title}`, tone: "dim" },
                ]);
                award("fortune");
                break;
            }
            case "theme":
                if (arg === "night" || arg === "day") {
                    document.documentElement.dataset.theme = arg;
                    try { localStorage.setItem("os-theme", arg); } catch { /* private mode */ }
                    sfxChain();
                    print([arg === "night" ? "lights off." : "lights on."]);
                    award("theme");
                } else {
                    print(["usage: theme day | theme night"]);
                }
                break;
            case "guestbook":
                if (!arg) { print(["usage: guestbook <message> — posts to the wall"]); break; }
                print([{ text: "posting to the wall...", tone: "dim" }]);
                fetch("/api/guestbook", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: "terminal visitor", note: arg }),
                })
                    .then(async (r) => {
                        const data = await r.json();
                        print([r.ok ? "posted. it's on the wall." : `wall says: ${data.error ?? "no"}`]);
                        if (r.ok) award("sign");
                    })
                    .catch(() => print(["the wall is unreachable."]));
                break;
            case "ping":
                if (arg && (arg.includes(site.domain) || arg.includes(site.brand.toLowerCase()))) {
                    print([`PING ${arg}: alive. 24ms.`]);
                } else {
                    print([`PING ${arg || "?"}: unreachable. probably shipping.`]);
                }
                break;
            case "date":
                print([new Date().toString()]);
                break;
            case "echo":
                print([arg]);
                break;
            case "pwd":
                print(["/home/you"]);
                break;
            case "history":
                print([
                    "  497  npm run dev",
                    "  498  npm run dev",
                    "  499  git push",
                    "  500  npm run dev",
                    { text: "  (and 843 more like that)", tone: "dim" },
                ]);
                break;
            case "clear":
                setLines([]);
                break;
            case "exit":
                print(["logout? click the red dot like everyone else."]);
                break;
            case "sudo":
                if (arg === "hire me" || arg === `hire ${site.handle}`) {
                    onOpen?.("contact");
                    print(["permission granted."]);
                    award("sudo");
                } else {
                    print(["no root for you. nice try."]);
                }
                break;
            case "rm":
                print(["no. this machine ships."]);
                break;
            case "vim":
            case "vi":
                setVimSince(Date.now());
                print([
                    "~",
                    "~",
                    "~",
                    { text: '"untitled" [New File]                    -- INSERT --', tone: "dim" },
                ]);
                break;
            case "nano":
                print(["at least you're honest. still no."]);
                break;
            case "print":
                print([{ text: "setting type...", tone: "dim" }]);
                import("@/utils/print")
                    .then(({ printLedger }) => printLedger())
                    .then((ok) => print([
                        ok ? "pressed. the front page is in your downloads."
                            : "the press jammed. try again.",
                    ]));
                break;
            case "matrix":
                print([
                    { text: "ｱ 0 �308 ｳ1ｴ 01ｵ ｶ10 ｷ 011ｸ0 1ｹ0 1", tone: "gold" },
                    { text: "1ｺ 01ｻ0 ｼ11 0ｽ 10ｾ0 ｿ01 ﾀ 100 ﾁ01", tone: "gold" },
                    "ok. that's enough.",
                ]);
                break;
            default:
                print([`command not found: ${head} — try 'help'`]);
        }
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            const value = input;
            setInput("");
            if (value.trim() && vimSince === null) {
                setHistory((h) => [...h.slice(-40), value]);
            }
            setHistIx(-1);
            run(value);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            const ix = histIx < 0 ? history.length - 1 : Math.max(0, histIx - 1);
            if (history[ix] !== undefined) { setHistIx(ix); setInput(history[ix]); }
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            const ix = histIx + 1;
            if (ix >= history.length) { setHistIx(-1); setInput(""); }
            else { setHistIx(ix); setInput(history[ix]); }
        } else if (e.key === "Tab") {
            e.preventDefault();
            const parts = input.split(/\s+/);
            if (parts.length === 1) {
                const hit = COMMANDS.find((c) => c.startsWith(parts[0]) && parts[0]);
                if (hit) setInput(hit + " ");
            } else {
                const last = parts[parts.length - 1];
                const pool = [...FILES, ".secret"];
                const hit = pool.find((f) => f.startsWith(last) && last);
                if (hit) setInput([...parts.slice(0, -1), hit].join(" "));
            }
        }
    };

    return (
        <div
            className="flex h-full min-h-0 flex-col font-[family-name:var(--mono)]"
            onClick={() => inputRef.current?.focus()}
            role="application"
            aria-label="Terminal"
        >
            <div ref={scrollRef} className="flex-1 overflow-auto">
                {lines.map((l, i) => (
                    <div
                        key={i}
                        className="whitespace-pre-wrap break-words leading-[1.75]"
                        style={{
                            color: l.tone === "gold" ? "#D9A441"
                                : l.tone === "in" ? "#E8E4D6"
                                    : l.tone === "dim" ? "#6E685E" : "#9B948A",
                        }}
                    >
                        {l.text || " "}
                    </div>
                ))}
            </div>
            <div className="mt-1 flex items-center gap-2 text-[12.5px]">
                <span style={{ color: "#D9A441" }}>{vimSince !== null ? "~" : PROMPT}</span>
                <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    className="flex-1 border-none bg-transparent outline-none"
                    style={{ color: "#E8E4D6", caretColor: "#D9A441" }}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoComplete="off"
                    aria-label="Terminal input"
                />
            </div>
        </div>
    );
};

export default TerminalApp;
