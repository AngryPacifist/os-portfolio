"use client";

import { APP_META, DOCK_GROUPS, renderIcon } from "./apps/manifest";

type DockProps = {
    openIds: Set<string>;
    onOpen: (id: string) => void;
};

const Dock = ({ openIds, onOpen }: DockProps) => {
    const click = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
        const btn = e.currentTarget;
        btn.classList.remove("bounce");
        void btn.offsetWidth;
        btn.classList.add("bounce");
        btn.addEventListener("animationend", () => btn.classList.remove("bounce"), { once: true });
        onOpen(id);
    };

    return (
        <nav
            aria-label="Dock"
            className="z-50 flex items-center justify-center gap-3 pb-4 pt-3"
            style={{ background: "linear-gradient(to top, var(--dock-fade), transparent)" }}
        >
            {DOCK_GROUPS.map((group, gi) => (
                <div key={gi} className="flex items-center gap-3">
                    {gi > 0 && <span aria-hidden className="h-[30px] w-px" style={{ background: "var(--line)" }} />}
                    {group.map((id) => {
                        const app = APP_META[id];
                        const title = app.dockTitle ?? app.title;
                        return (
                            <button
                                key={id}
                                title={title}
                                aria-label={title}
                                onClick={(e) => click(e, id)}
                                className={`dock-btn ${openIds.has(id) ? "open" : ""}`}
                                style={app.tileStyle}
                            >
                                {renderIcon(app.icon, "dock")}
                            </button>
                        );
                    })}
                </div>
            ))}
        </nav>
    );
};

export default Dock;
