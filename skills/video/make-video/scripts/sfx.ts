#!/usr/bin/env bun
/**
 * sfx: synthesize UI sound effects with ffmpeg lavfi recipes. No assets, no
 * network. Output is 48 kHz wav, peak-normalized near -3 dBFS.
 *
 * Usage:
 *   bun sfx.ts --out sfx/ [--only click,pop] [--variants 3] [--seed 1]
 *
 * Names: click pop blip whoosh whoosh_sweep thump riser glitch typing ding
 * chime drone stamp.
 *
 * Variants: `--variants N` writes <name>_1.wav ... <name>_N.wav. Each gets a
 * seeded pitch jitter (+-8%) and gain jitter (+-2 dB around -3 dBFS peak), so a
 * rerun with the same seed gives the same files. `--variants 0` writes one
 * plain <name>.wav with no jitter.
 *
 * Needs ffmpeg on PATH: see ../setup.md.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const SR = 48000;
export const PEAK_DB = -3;
export const PITCH_JITTER = 0.08;
export const GAIN_JITTER_DB = 2;

export interface Recipe {
  /** lavfi sources, one `-f lavfi -i` each */
  inputs: string[];
  /** filtergraph from [0],[1].. to the label [out] */
  graph: string;
}

const tone = (expr: string, d: number) => `aevalsrc='${expr}':d=${d}:s=${SR}`;
const noise = (d: number, color: string, amp: number) => `anoisesrc=d=${d}:c=${color}:r=${SR}:a=${amp}`;

const SWEEP = [
  [0, 500],
  [0.1, 1500],
  [0.2, 4000],
  [0.3, 8000],
  [0.4, 3000],
  [0.5, 1000],
]
  .map(([t, f]) => `${t.toFixed(2)} lowpass@lp frequency ${f}`)
  .join("; ");

/** Key offsets (s) and pitch ratios for the typing burst. */
const KEYS: [number, number][] = [
  [0, 1],
  [0.09, 1.1],
  [0.175, 0.92],
  [0.29, 1.05],
  [0.36, 0.97],
];

const typing = (): Recipe => {
  const inputs = KEYS.map(() => noise(0.03, "white", 0.9));
  const legs = KEYS.map(([t, r], i) => {
    const ms = Math.round(t * 1000);
    return `[${i}]highpass=f=2500,lowpass=f=9000,afade=t=out:st=0.002:d=0.028:curve=exp,asetrate=${SR}*${r},aresample=${SR},adelay=${ms}|${ms}[k${i}]`;
  });
  const sum = KEYS.map((_, i) => `[k${i}]`).join("");
  return { inputs, graph: `${legs.join(";")};${sum}amix=inputs=${KEYS.length}:normalize=0[out]` };
};

export const RECIPES = {
  click: () => ({
    inputs: [noise(0.03, "white", 0.9)],
    graph: "[0]highpass=f=2500,lowpass=f=9000,afade=t=out:st=0.002:d=0.028:curve=exp[out]",
  }),
  pop: () => ({
    inputs: [tone("0.8*sin(2*PI*(180*t+(700*0.03)*(1-exp(-t/0.03))))*exp(-t*28)", 0.25)],
    graph: "[0]anull[out]",
  }),
  blip: () => ({
    inputs: [tone("0.5*sin(2*PI*1320*t)*exp(-t*18)+0.25*sin(2*PI*1980*t)*exp(-t*22)", 0.3)],
    graph: "[0]anull[out]",
  }),
  whoosh: () => ({
    inputs: [noise(0.6, "pink", 0.8)],
    graph:
      "[0]bandpass=f=400:width_type=q:w=1.2,afade=t=in:d=0.25:curve=ipar,afade=t=out:st=0.25:d=0.35:curve=qsin,highpass=f=200[out]",
  }),
  whoosh_sweep: () => ({
    inputs: [noise(0.7, "white", 0.9)],
    graph: `[0]asendcmd=c='${SWEEP}',lowpass@lp=f=500,highpass=f=150,afade=t=in:d=0.3:curve=ipar,afade=t=out:st=0.3:d=0.4:curve=qsin[out]`,
  }),
  thump: () => ({
    inputs: [tone("0.9*sin(2*PI*(45*t+(110*0.05)*(1-exp(-t/0.05))))*exp(-t*9)", 0.6)],
    graph: "[0]anull[out]",
  }),
  riser: () => ({
    inputs: [tone("0.3*sin(2*PI*(200*t+500*t*t))*t/1.5", 1.5), noise(1.5, "pink", 0.4)],
    graph:
      "[1]highpass=f=1500,afade=t=in:d=1.5:curve=exp[n];[0][n]amix=inputs=2:normalize=0,afade=t=out:st=1.45:d=0.05[out]",
  }),
  glitch: () => ({
    inputs: [tone("0.6*sgn(sin(2*PI*(900+400*sin(2*PI*30*t))*t))*gt(sin(2*PI*22*t),0)", 0.3)],
    graph: "[0]acrusher=bits=6:mix=1,afade=t=out:st=0.25:d=0.05[out]",
  }),
  typing,
  /** two-tone ding: 1037 Hz, then a fourth above */
  ding: () => ({
    inputs: [
      tone(
        "0.6*sin(2*PI*1037*t)*exp(-t*9)+0.5*gte(t,0.12)*sin(2*PI*1383*t)*exp(-(t-0.12)*8)",
        0.7,
      ),
    ],
    graph: "[0]anull[out]",
  }),
  /** end-card bell: 1660 Hz with an inharmonic partial, long decay */
  chime: () => ({
    inputs: [
      tone(
        "0.5*sin(2*PI*1660*t)*exp(-t*3.2)+0.2*sin(2*PI*1660*2.76*t)*exp(-t*5)+0.1*sin(2*PI*1660*5.4*t)*exp(-t*8)",
        1.6,
      ),
    ],
    graph: "[0]afade=t=out:st=1.4:d=0.2[out]",
  }),
  /** 108 Hz plus octave, slight detune per channel: stereo */
  drone: () => ({
    inputs: [
      tone(
        "0.5*sin(2*PI*108*t)+0.25*sin(2*PI*216*t)|0.5*sin(2*PI*108.4*t)+0.25*sin(2*PI*215.6*t)",
        8,
      ),
    ],
    graph: "[0]afade=t=in:d=2:curve=qsin,afade=t=out:st=5.5:d=2.5:curve=qsin[out]",
  }),
  /** low thud plus a dull paper-slap noise burst */
  stamp: () => ({
    inputs: [tone("0.9*sin(2*PI*(70*t+(90*0.04)*(1-exp(-t/0.04))))*exp(-t*14)", 0.4), noise(0.4, "brown", 0.9)],
    graph:
      "[1]lowpass=f=1800,afade=t=out:st=0.005:d=0.12:curve=exp[n];[0][n]amix=inputs=2:normalize=0[out]",
  }),
} satisfies Record<string, () => Recipe>;

export type SfxName = keyof typeof RECIPES;
export const NAMES = Object.keys(RECIPES) as SfxName[];

/** Deterministic PRNG in [0,1) (mulberry32). */
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

export interface Jitter {
  pitch: number;
  gainDb: number;
}

/** Variant 1..N jitter, stable for (seed, name, index). Index 0 = none. */
export const jitterFor = (seed: number, name: string, index: number): Jitter => {
  if (index === 0) return { pitch: 1, gainDb: 0 };
  const r = rng(seed * 1000003 + hash(`${name}:${index}`));
  return { pitch: 1 + (r() * 2 - 1) * PITCH_JITTER, gainDb: (r() * 2 - 1) * GAIN_JITTER_DB };
};

/** ffmpeg args for pass 1: raw recipe render with pitch jitter applied. */
export const buildArgs = (name: SfxName, pitch: number, out: string) => {
  const r = RECIPES[name]();
  const tail = pitch === 1 ? "" : `;[out]asetrate=${(SR * pitch).toFixed(2)},aresample=${SR}[outp]`;
  const label = pitch === 1 ? "[out]" : "[outp]";
  return [
    "-y",
    "-loglevel",
    "error",
    ...r.inputs.flatMap((i) => ["-f", "lavfi", "-i", i]),
    "-filter_complex",
    r.graph + tail,
    "-map",
    label,
    "-ar",
    String(SR),
    out,
  ];
};

/** Gain (dB) that lifts a measured max_volume to the target peak. */
export const gainToPeak = (maxVolumeDb: number, targetDb: number) => targetDb - maxVolumeDb;

export const parseMaxVolume = (stderr: string) => {
  const m = /max_volume:\s*(-?[\d.]+) dB/.exec(stderr);
  return m ? Number(m[1]) : null;
};

const run = async (cmd: string[]) => {
  const p = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  const [stderr, code] = await Promise.all([new Response(p.stderr).text(), p.exited]);
  if (code !== 0) throw new Error(`${cmd.join(" ")}\n${stderr}`);
  return stderr;
};

const render = async (name: SfxName, j: Jitter, out: string, tmp: string) => {
  const raw = join(tmp, `${name}.raw.wav`);
  await run(["ffmpeg", ...buildArgs(name, j.pitch, raw)]);
  const max = parseMaxVolume(await run(["ffmpeg", "-i", raw, "-af", "volumedetect", "-f", "null", "-"]));
  if (max === null) throw new Error(`cannot measure peak of ${name}`);
  const g = gainToPeak(max, PEAK_DB + j.gainDb);
  await run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", `volume=${g.toFixed(3)}dB`, "-ar", String(SR), out]);
};

export const parseArgs = (argv: string[]) => {
  const get = (k: string) => {
    const i = argv.indexOf(`--${k}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const only = get("only")?.split(",").map((s) => s.trim()).filter(Boolean);
  const bad = only?.filter((n) => !(n in RECIPES));
  if (bad?.length) throw new Error(`unknown sound(s): ${bad.join(", ")}. Known: ${NAMES.join(", ")}`);
  return {
    out: get("out") ?? "sfx",
    only: (only as SfxName[] | undefined) ?? NAMES,
    variants: Number(get("variants") ?? 3),
    seed: Number(get("seed") ?? 1),
  };
};

const main = async () => {
  for (const bin of ["ffmpeg"])
    if (!Bun.which(bin)) throw new Error(`${bin} not found on PATH. Install it: see ../setup.md`);
  const a = parseArgs(process.argv.slice(2));
  mkdirSync(a.out, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), "sfx-"));
  try {
    for (const name of a.only) {
      const files = a.variants === 0 ? [`${name}.wav`] : Array.from({ length: a.variants }, (_, i) => `${name}_${i + 1}.wav`);
      for (const [i, f] of files.entries()) {
        const j = jitterFor(a.seed, name, a.variants === 0 ? 0 : i + 1);
        await render(name, j, join(a.out, f), tmp);
        console.log(`${join(a.out, f)}  pitch x${j.pitch.toFixed(3)}  gain ${j.gainDb.toFixed(2)} dB`);
      }
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

if (import.meta.main)
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
