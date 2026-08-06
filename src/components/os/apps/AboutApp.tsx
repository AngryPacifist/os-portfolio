import Image from "next/image";
import { affiliations } from "@/utils/os-data";
import { site } from "@/config/site";

const AboutApp = () => (
    <>
        <div className="mb-3.5 flex items-center gap-3">
            <Image
                src="/assets/avatar.png"
                alt={site.name}
                width={44}
                height={44}
                className="rounded-full border"
                style={{ borderColor: "var(--line)" }}
            />
            <p className="text-xs uppercase tracking-[0.05em]" style={{ color: "var(--accent)" }}>
                {site.roleLine}
            </p>
        </div>
        <div className="max-w-[46ch] space-y-3">
            <p>
                {site.name}. This is where you introduce yourself in a sentence or two. Say
                what you make and how you think about it.
            </p>
            <p>
                Currently building things, shipping tools, and writing on{" "}
                <a href={site.substackUrl} target="_blank" rel="noopener noreferrer">Substack</a>.
                A line about what came before.
            </p>
            <p>
                Something human here: what you do when you are not at the keyboard.
            </p>

            <p className="pt-2 text-[11px] tracking-[0.22em]" style={{ color: "var(--faint)" }}>THE APPROACH</p>
            <p>
                A short paragraph on how you work. What you value, what you optimize for, and the
                kind of problems you like to sit with. Keep it concrete.
            </p>

            <p className="pt-2 text-[11px] tracking-[0.22em]" style={{ color: "var(--faint)" }}>AFFILIATIONS</p>
            <ul className="space-y-1.5 text-[12.5px]">
                {affiliations.map((a) => (
                    <li key={a.name}>
                        <a href={a.href} target="_blank" rel="noopener noreferrer">{a.name}</a>
                        <span className="block text-[11.5px]" style={{ color: "var(--faint)" }}>{a.role}</span>
                    </li>
                ))}
            </ul>
        </div>
    </>
);

export default AboutApp;
