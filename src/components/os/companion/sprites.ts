/**
 * Sprite data for the desk companion engine (see DeskCats.tsx / PhoneCat.tsx).
 *
 * THIS IS A PLACEHOLDER. The companion engine ships UNMOUNTED by default (the
 * desk is empty). Everything below is a simple example so the engine compiles
 * and so you can see the format. To bring the desk to life:
 *   1. Redraw the grids below into whatever creature(s) you like.
 *   2. Mount <DeskCats /> in components/os/Desktop.tsx and <PhoneCat /> in
 *      components/os/Phone.tsx (both are commented out there).
 *
 * ---- Grid format ----
 * Each frame is an array of equal-or-ragged rows (the renderer pads to the
 * widest row). Each character maps to a color in the palette; "." is
 * transparent. Sprites are drawn facing LEFT; the engine flips them
 * horizontally when they move right. A pose is an array of frames the engine
 * cycles through to animate. The engine expects these poses on every creature:
 * sit, sleep, walk, groom, stumble.
 *
 * Palette keys used below: o outline · b body · e eye · n nose · w belly.
 * Add your own keys freely and define them in the palette object.
 */

export type SpritePalette = Record<string, string>;
// Kept for the engine's imports; think of it as "creature palette".
export type CatPalette = SpritePalette;

export type CatFrames = {
    sit: string[][];
    sleep: string[][];
    walk: string[][];
    groom: string[][];
    stumble: string[][];
};

/* Two example palettes over one example creature. Repalette or replace freely. */
export const CREATURE_A_PALETTE: CatPalette = {
    o: "#3B3B47",
    b: "#8A8FA3",
    e: "#22242C",
    n: "#C98B9B",
    w: "#C7CBD6",
};

export const CREATURE_B_PALETTE: CatPalette = {
    o: "#40382F",
    b: "#C9B79C",
    e: "#2C2822",
    n: "#C98B9B",
    w: "#E7DCC9",
};

const SIT_A = [
    "...oooo...",
    "..o####o..",
    ".o######o.",
    ".o#e##e#o.",
    ".o######o.",
    ".o##nn##o.",
    ".ow####wo.",
    "..o####o..",
    "..o#..#o..",
    "...oo.oo..",
];
const SIT_B = [
    "...oooo...",
    "..o####o..",
    ".o######o.",
    ".o#----#o.".replace(/-/g, "#"), // eyes closed (blink frame)
    ".o######o.",
    ".o##nn##o.",
    ".ow####wo.",
    "..o####o..",
    "..o#..#o..",
    "...oo.oo..",
];

const SLEEP = [
    "..........",
    "...oooo...",
    "..o####o..",
    ".o##ee##o.",
    ".ow####wo.",
    ".o######o.",
    "..oooooo..",
    "..........",
];

const WALK_A = [
    "...oooo...",
    "..o####o..",
    ".o######o.",
    ".o#e##e#o.",
    ".o######o.",
    ".ow####wo.",
    ".o######o.",
    "..o#..#o..",
    "..o#..#o..",
    "...o..o...",
];
const WALK_B = [
    "...oooo...",
    "..o####o..",
    ".o######o.",
    ".o#e##e#o.",
    ".o######o.",
    ".ow####wo.",
    ".o######o.",
    "..o#..#o..",
    "...o..o#..",
    "..o....o..",
];

const GROOM = [
    "..........",
    "...oooo...",
    "..o####o..",
    ".ow#e##eo.",
    ".ow####o..",
    ".o######o.",
    ".o##nn##o.",
    "..o####o..",
    "..o#..#o..",
    "...oo.oo..",
];

const STUMBLE = [
    "..oo..oo..",
    ".o##oo##o.",
    ".o#e##e#o.",
    ".o######o.",
    ".o##nn##o.",
    "..o####o..",
    ".o#o..o#o.",
    "..........",
];

/** One example creature, shared by both palettes. Replace with your own. */
export const CREATURE_FRAMES: CatFrames = {
    sit: [SIT_A, SIT_B],
    sleep: [SLEEP, SLEEP],
    walk: [WALK_A, WALK_B],
    groom: [GROOM, GROOM],
    stumble: [STUMBLE],
};

/** A small resting spot, e.g. a basket with a couple of shapes asleep. */
export const BASKET_PALETTE: SpritePalette = {
    o: "#4A392A",
    r: "#B08148",
    R: "#8A5F33",
    "1": "#9AA0B0",
    "2": "#C9B79C",
};
export const BASKET_FRAMES: string[][] = [
    [
        "...ooo...ooo...",
        "..o111o.o222o..",
        ".oorrrrrrrrroo.",
        ".orRrRrRrRrRro.",
        "..orrrrrrrrro..",
        "...ooooooooo...",
    ],
    [
        "...ooo...ooo...",
        "..o111o.o222o..",
        ".oorrrrrrrrroo.",
        ".orRrRrRrRrRro.",
        "..orrrrrrrrro..",
        "...ooooooooo...",
    ],
];

/** A toy the creatures can chase. Kept generic. */
export const FEATHER_PALETTE: SpritePalette = {
    o: "#5A3A1B",
    f: "#C1272D",
    g: "#D9A441",
    s: "#7A5230",
};
export const FEATHER_FRAMES: string[][] = [
    [
        "....o....",
        "...ogo...",
        "..ofgfo..",
        ".offgffo.",
        ".offgffo.",
        "..ofgfo..",
        "...ogo...",
        "....s....",
        "....s....",
    ],
    [
        ".....o...",
        "....ogo..",
        "...ofgfo.",
        "..offgffo",
        ".offgffo.",
        "..ofgfo..",
        "...ogo...",
        "....s....",
        "...s.....",
    ],
];
