import { hireTracks, projects, toolsLine } from "@/utils/os-data";

export const HireApp = ({ onOpenContact }: { onOpenContact: () => void }) => (
    <>
        {hireTracks.map((track) => (
            <div key={track.title} className="mb-4">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--accent)" }}>
                    {track.title}
                </h3>
                <p className="mb-1.5 mt-0.5 text-[12px]" style={{ color: "var(--faint)" }}>{track.desc}</p>
                <ul className="space-y-1 text-[12.5px]">
                    {track.items.map((item) => (
                        <li key={item} className="flex gap-2">
                            <span style={{ color: "var(--up)" }}>✓</span>
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        ))}
        <p className="mb-4 text-[11px] leading-relaxed" style={{ color: "var(--faint)" }}>{toolsLine}</p>
        <button
            onClick={onOpenContact}
            className="cursor-pointer rounded-lg border px-4 py-2 text-xs tracking-[0.06em] transition-colors hover:bg-[var(--accent)] hover:text-[var(--chrome)]"
            style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
        >
            Start a conversation →
        </button>
    </>
);

export const ProjectsApp = () => (
    <>
        {projects.map((p) => (
            <a
                key={p.name}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-2.5 block rounded-xl border p-3.5 no-underline transition-colors hover:border-[var(--accent)]"
                style={{ borderColor: "var(--line)" }}
            >
                <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px]" style={{ color: "var(--ink)" }}>{p.name}</span>
                    <span className="text-[10.5px] tracking-[0.04em]" style={{ color: "var(--faint)" }}>
                        {p.tech.join(" · ")}
                    </span>
                </div>
                <p className="mt-0.5 text-[11.5px]" style={{ color: "var(--dim)" }}>{p.desc}</p>
            </a>
        ))}
        <p className="text-[11px]" style={{ color: "var(--faint)" }}>
            The flagship products live in the dock.
        </p>
    </>
);
