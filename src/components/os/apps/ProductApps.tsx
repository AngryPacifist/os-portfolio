/* Example product windows. Each keeps its OWN branding inside its window; the
   OS chrome never absorbs it. That is the whole idea: the dock and menu bar are
   your OS, but a product window looks like the product.

   These four are placeholders. Replace them with your real products, or delete
   the ones you don't need (and remove their entries from apps/manifest.tsx and
   apps/registry.tsx). */

const link = "text-[11px] uppercase tracking-[0.16em] hover:no-underline";

/** The flagship example: a dark window with the product's own accent and a
    little motion. Shows how far a product window can drift from the OS chrome. */
export const AuroraApp = () => (
    <div>
        <h2
            className="font-extrabold leading-none tracking-[-0.028em] text-[#F5F3EF]"
            style={{ fontFamily: "var(--sans)", fontSize: 26 }}
        >
            Aurora
        </h2>
        <div className="my-4 h-[3px] w-[200px] overflow-hidden rounded-full bg-[rgba(245,243,239,0.12)]">
            <span
                className="block h-full w-[38%] rounded-full"
                style={{
                    background: "linear-gradient(100deg,#8B5CF6 0%,#22D3EE 100%)",
                    animation: "prod-slide 1.85s cubic-bezier(0.65,0,0.35,1) infinite",
                }}
            />
        </div>
        <style>{`@keyframes prod-slide{0%{transform:translateX(-105%)}100%{transform:translateX(285%)}}`}</style>
        <div className="text-[12.5px] leading-[1.8] text-[rgba(245,243,239,0.6)]">
            Your flagship product goes here. One line on what it is, one on the
            interesting technical decision, one on traction. The window carries the
            product&apos;s palette, not the OS theme.
        </div>
        <a
            href="https://example.com"
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-4 inline-block text-[#8B5CF6] ${link}`}
        >
            aurora.example.com ↗
        </a>
    </div>
);

export const BeaconApp = () => (
    <div>
        <p className="text-xs uppercase tracking-[0.14em] text-[#2FBFA6]">a second product</p>
        <p className="mt-2">
            A short description of another thing you built. Keep it to what it does and
            who it is for.
        </p>
        <p className="mt-2.5 text-[11.5px]" style={{ color: "var(--faint)" }}>
            <a href="https://example.com" target="_blank" rel="noopener noreferrer">beacon.example.com ↗</a> · built solo
        </p>
    </div>
);

export const CobaltApp = () => (
    <div>
        <p className="mb-3">
            A third product window. Use the rows below for a few facts, metrics, or the
            shape of what it does.
        </p>
        {[
            ["what it is", "one clear line"],
            ["how it works", "the interesting bit"],
            ["status", "live, in beta, whatever"],
        ].map(([a, b]) => (
            <div key={a} className="flex justify-between gap-3 border-b py-2 text-xs" style={{ borderColor: "var(--line)" }}>
                <span style={{ color: "var(--faint)" }}>{a}</span>
                <span style={{ color: "#3B82F6" }}>{b}</span>
            </div>
        ))}
        <p className="mt-3 text-[11.5px]" style={{ color: "var(--faint)" }}>
            <a href="https://example.com" target="_blank" rel="noopener noreferrer">cobalt.example.com ↗</a>
        </p>
    </div>
);

export const DriftApp = () => (
    <div>
        <p className="mb-2.5">
            A fourth example, built with a team or a client. Say who you worked with and
            what you owned.
        </p>
        {[
            ["Phase one", "shipped"],
            ["Phase two", "up next"],
        ].map(([a, b]) => (
            <div key={a} className="flex justify-between border-b py-[7px] text-[12.5px]" style={{ borderColor: "var(--line)" }}>
                <span>{a}</span>
                <span style={{ color: "var(--dim)" }}>{b}</span>
            </div>
        ))}
        <p className="mt-3 text-[11.5px]" style={{ color: "var(--faint)" }}>
            <a href="https://example.com" target="_blank" rel="noopener noreferrer">drift.example.com ↗</a>
        </p>
    </div>
);
