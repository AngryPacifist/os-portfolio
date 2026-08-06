/**
 * Sound design: mechanical and analog, no digital bleeps. Everything is
 * synthesized live through WebAudio (filtered noise bursts and short thumps),
 * so there are no audio assets to load. All triggers are clicks, so the
 * browser's first-gesture audio rule is satisfied by construction.
 *
 * Master mute lives in localStorage("os-sound"); default is on.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabledCache: boolean | null = null;
let active = 0;

export const soundEnabled = (): boolean => {
    if (enabledCache !== null) return enabledCache;
    if (typeof window === "undefined") return true;
    try {
        enabledCache = localStorage.getItem("os-sound") !== "off";
    } catch {
        enabledCache = true;
    }
    return enabledCache;
};

export const setSoundEnabled = (on: boolean) => {
    enabledCache = on;
    try {
        localStorage.setItem("os-sound", on ? "on" : "off");
    } catch { /* private mode */ }
};

const ac = (): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!ctx) {
        const AC = window.AudioContext
            ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
};

/** Concurrency + mute gate. Returns the context when a sound may play. */
const gate = (): AudioContext | null => {
    if (!soundEnabled() || active >= 2) return null;
    const c = ac();
    if (!c || !master) return null;
    /* A context born outside a user gesture stays suspended; scheduling on it
       would burst everything out later on resume. Skip those sounds. */
    if (c.state !== "running") return null;
    active++;
    setTimeout(() => { active = Math.max(0, active - 1); }, 350);
    return c;
};

type ToneOpts = {
    from: number;
    to?: number;
    dur: number;
    vol: number;
    type?: OscillatorType;
    lp?: number;
    delay?: number;
};

const tone = (c: AudioContext, { from, to, dur, vol, type = "sine", lp, delay = 0 }: ToneOpts) => {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let head: AudioNode = osc;
    if (lp) {
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = lp;
        head.connect(f);
        head = f;
    }
    head.connect(g);
    g.connect(master as GainNode);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
};

type NoiseOpts = {
    dur: number;
    vol: number;
    hp?: number;
    lp?: number;
    delay?: number;
};

const noise = (c: AudioContext, { dur, vol, hp, lp, delay = 0 }: NoiseOpts) => {
    if (!noiseBuf) return;
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let head: AudioNode = src;
    if (hp) {
        const f = c.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = hp;
        head.connect(f);
        head = f;
    }
    if (lp) {
        const f = c.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = lp;
        head.connect(f);
        head = f;
    }
    head.connect(g);
    g.connect(master as GainNode);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
};

/** Window open: a soft typewriter thock. */
export const sfxOpen = () => {
    const c = gate();
    if (!c) return;
    tone(c, { from: 170, to: 85, dur: 0.09, vol: 0.35, lp: 600 });
    noise(c, { dur: 0.035, vol: 0.18, lp: 900 });
};

/** Window close: a lighter tick. */
export const sfxClose = () => {
    const c = gate();
    if (!c) return;
    tone(c, { from: 240, to: 140, dur: 0.05, vol: 0.16, lp: 900 });
    noise(c, { dur: 0.02, vol: 0.1, hp: 1200, lp: 4000 });
};

/** Rubber stamp thunk, synced with the RECEIVED animation. */
export const sfxStamp = () => {
    const c = gate();
    if (!c) return;
    tone(c, { from: 90, to: 45, dur: 0.16, vol: 0.55, lp: 350 });
    noise(c, { dur: 0.06, vol: 0.28, lp: 500 });
};

/** Cassette door clunk for play and pause. */
export const sfxClunk = () => {
    const c = gate();
    if (!c) return;
    tone(c, { from: 130, to: 75, dur: 0.06, vol: 0.3, lp: 700 });
    tone(c, { from: 100, to: 60, dur: 0.07, vol: 0.24, lp: 600, delay: 0.055 });
};

/** Fast-wind chirp for track skips. */
export const sfxWind = () => {
    const c = gate();
    if (!c) return;
    noise(c, { dur: 0.13, vol: 0.12, hp: 700, lp: 2600 });
    tone(c, { from: 500, to: 1400, dur: 0.12, vol: 0.05, type: "triangle" });
};

/** Pull-chain lamp click for the theme toggle. */
export const sfxChain = () => {
    const c = gate();
    if (!c) return;
    noise(c, { dur: 0.018, vol: 0.2, hp: 1800, lp: 6000 });
    noise(c, { dur: 0.015, vol: 0.12, hp: 1400, lp: 5000, delay: 0.07 });
};

/**
 * Cat purr for a successful pet: breathy, not tonal. Low-passed noise pulsed
 * at purr rate; no pitched oscillator (that reads as an engine).
 */
export const sfxPurr = () => {
    const c = gate();
    if (!c || !noiseBuf) return;
    const t0 = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;

    const dark = c.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 420;
    const darker = c.createBiquadFilter();
    darker.type = "lowpass";
    darker.frequency.value = 700;

    /* The pulse: near-full-depth amplitude modulation around 25Hz. */
    const pulse = c.createGain();
    pulse.gain.value = 0.5;
    const lfo = c.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 25;
    const lfoDepth = c.createGain();
    lfoDepth.gain.value = 0.45;
    lfo.connect(lfoDepth);
    lfoDepth.connect(pulse.gain);

    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.3, t0 + 0.16);
    g.gain.setValueAtTime(0.3, t0 + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.75);

    src.connect(dark);
    dark.connect(darker);
    darker.connect(pulse);
    pulse.connect(g);
    g.connect(master as GainNode);
    src.start(t0);
    lfo.start(t0);
    src.stop(t0 + 0.8);
    lfo.stop(t0 + 0.8);
};

/** Soft paper flick for the welcome notification. */
export const sfxFlick = () => {
    const c = gate();
    if (!c) return;
    noise(c, { dur: 0.045, vol: 0.14, hp: 900, lp: 4500 });
};
