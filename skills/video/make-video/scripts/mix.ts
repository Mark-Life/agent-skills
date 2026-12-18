#!/usr/bin/env bun
/**
 * mix: build the whole soundtrack from timeline.json in one ffmpeg run.
 * Places SFX, VO and music at their times, ducks music under VO, applies
 * muffle/silence spans, then loudness-normalizes in two passes.
 *
 * Usage:
 *   bun mix.ts timeline.json --out mix.wav [--stems dir]
 *
 * Paths in the timeline (sfx/, vo/, music/) resolve against the timeline's
 * folder. Output: 48 kHz stereo wav, I=-14 LUFS, TP=-1.5 dBTP, LRA=11, exactly
 * `duration` seconds. `--stems dir` also writes sfx.wav, vo.wav, music.wav
 * (pre-fx, pre-loudnorm) for inspection.
 *
 * Defaults: SFX gain -12 dB (event `gain` overrides); music gain -14 dB (cue
 * `gain` overrides); VO at 0 dB. Duck: threshold=0.03 ratio=8 attack=20
 * release=400 ms. Mono sources are panned; stereo sources are downmixed first.
 * Music shorter than `out - in` ends early: loop it in the source file.
 *
 * Needs ffmpeg on PATH: see ../setup.md.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  DEFAULT_SFX_GAIN,
  loadTimeline,
  panOf,
  resolveSfx,
  sfxStart,
  type Timeline,
} from "./lib/timeline.ts";

export const TARGET = { I: -14, TP: -1.5, LRA: 11 };
export const DEFAULT_MUSIC_GAIN = -14;
export const DUCK = "threshold=0.03:ratio=8:attack=20:release=400";

export interface PlanSfx {
  file: string;
  startMs: number;
  gainDb: number;
  pan: number;
}
export interface PlanVo {
  file: string;
  startMs: number;
}
export interface PlanMusic {
  file: string;
  startMs: number;
  offset: number;
  length: number;
  gainDb: number;
  duck: boolean;
  fadeIn: number;
  fadeOut: number;
}
export interface PlanFx {
  kind: "muffle" | "silence";
  from: number;
  to: number;
  gainDb: number;
}
export interface Plan {
  duration: number;
  sfx: PlanSfx[];
  vo: PlanVo[];
  music: PlanMusic[];
  fx: PlanFx[];
}

export type Bus = "full" | "sfx" | "vo" | "music";

const n3 = (x: number) => x.toFixed(3);
const ms = (s: number) => Math.round(s * 1000);

/** Resolve every timeline reference to a file. Throws one error listing all misses. */
export const planMix = (tl: Timeline, root: string): Plan => {
  const missing: string[] = [];
  const seen = new Map<string, number>();
  const sfx: PlanSfx[] = [];
  for (const e of tl.events) {
    if (!e.sfx) continue;
    const idx = seen.get(e.sfx) ?? 0;
    seen.set(e.sfx, idx + 1);
    const file = resolveSfx(root, e.sfx, idx);
    if (!file) {
      missing.push(`sfx "${e.sfx}" (event at t=${e.t}): run sfx.ts or add sfx/${e.sfx}.wav`);
      continue;
    }
    sfx.push({ file, startMs: ms(sfxStart(e)), gainDb: e.gain ?? DEFAULT_SFX_GAIN, pan: panOf(e, tl.width) });
  }
  const vo: PlanVo[] = [];
  for (const v of tl.vo ?? []) {
    const file = v.file ? resolve(root, v.file) : "";
    if (!file || !existsSync(file)) missing.push(`vo "${v.id}": file ${v.file ?? "(unset)"} not found: run tts.ts`);
    else vo.push({ file, startMs: ms(v.t) });
  }
  const music: PlanMusic[] = [];
  for (const m of tl.music ?? []) {
    const file = resolve(root, m.file);
    if (!existsSync(file)) missing.push(`music file ${m.file} not found`);
    else
      music.push({
        file,
        startMs: ms(m.in),
        offset: m.offset ?? 0,
        length: m.out - m.in,
        gainDb: m.gain ?? DEFAULT_MUSIC_GAIN,
        duck: m.duck ?? false,
        fadeIn: m.fadeIn ?? 0,
        fadeOut: m.fadeOut ?? 0,
      });
  }
  if (missing.length) throw new Error(`missing inputs:\n  ${missing.join("\n  ")}`);
  const fx = (tl.fx ?? []).map((f) => ({ kind: f.kind, from: f.from, to: f.to, gainDb: f.gain ?? 0 }));
  return { duration: tl.duration, sfx, vo, music, fx };
};

/** Left/right gains for pan -1..1: attenuate the far side, never boost. */
export const panGains = (pan: number) => ({ l: Math.min(1, 1 - pan), r: Math.min(1, 1 + pan) });

const base = (label: string, d: number) => `anullsrc=r=48000:cl=stereo:d=${n3(d)}[${label}]`;

/** Split `src` into one output per name; a single name needs no asplit. */
const fanout = (src: string, names: string[]) =>
  names.length === 1 ? `[${src}]anull[${names[0]}]` : `[${src}]asplit=${names.length}${names.map((n) => `[${n}]`).join("")}`;

/**
 * Build the filter_complex for one bus. Returns the input files in `-i` order,
 * the graph, and the output label. Pure: no file access.
 */
export const buildGraph = (plan: Plan, bus: Bus = "full") => {
  const D = plan.duration;
  const inputs: string[] = [];
  const parts: string[] = [];
  const add = (f: string) => inputs.push(f) - 1;
  const wantSfx = bus === "full" || bus === "sfx";
  const wantVo = bus === "full" || bus === "vo";
  const wantMusic = bus === "full" || bus === "music";

  // SFX bus
  const sfxLabels: string[] = [];
  if (wantSfx)
    plan.sfx.forEach((s, i) => {
      const k = add(s.file);
      const { l, r } = panGains(s.pan);
      parts.push(
        `[${k}]aformat=sample_rates=48000:channel_layouts=mono,volume=${n3(s.gainDb)}dB,pan=stereo|c0=${n3(l)}*c0|c1=${n3(r)}*c0,adelay=${s.startMs}|${s.startMs}[s${i}]`,
      );
      sfxLabels.push(`s${i}`);
    });
  const sfxOut = wantSfx ? mixBus(parts, "sfx", sfxLabels, D) : null;

  // VO bus (also needed as ducking sidechain)
  const ducked = plan.music.map((m, i) => (m.duck ? i : -1)).filter((i) => i >= 0);
  const needVoForDuck = wantMusic && ducked.length > 0 && plan.vo.length > 0;
  const voLabels: string[] = [];
  if (wantVo || needVoForDuck)
    plan.vo.forEach((v, i) => {
      const k = add(v.file);
      parts.push(
        `[${k}]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${v.startMs}|${v.startMs}[v${i}]`,
      );
      voLabels.push(`v${i}`);
    });
  let voOut: string | null = null;
  const scNames: string[] = [];
  if (voLabels.length) {
    const consumers = [...(wantVo ? ["voOut"] : []), ...(needVoForDuck ? ducked.map((i) => `sc${i}`) : [])];
    mixBus(parts, "vobus", voLabels, D);
    parts.push(fanout("vobus", consumers));
    if (wantVo) voOut = "voOut";
    if (needVoForDuck) scNames.push(...ducked.map((i) => `sc${i}`));
  } else if (wantVo) {
    parts.push(base("voOut", D));
    voOut = "voOut";
  }

  // Music bus
  const musLabels: string[] = [];
  if (wantMusic)
    plan.music.forEach((m, i) => {
      const k = add(m.file);
      const f: string[] = [
        `aformat=sample_rates=48000:channel_layouts=stereo`,
        `atrim=start=${n3(m.offset)}:duration=${n3(m.length)}`,
        "asetpts=PTS-STARTPTS",
      ];
      if (m.fadeIn > 0) f.push(`afade=t=in:d=${n3(m.fadeIn)}`);
      if (m.fadeOut > 0) f.push(`afade=t=out:st=${n3(Math.max(0, m.length - m.fadeOut))}:d=${n3(m.fadeOut)}`);
      // After an atrim with start > 0, adelay stamps its padding with invalid pts,
      // so the closing atrim dropped the delay. Restamp from the sample count.
      f.push(`volume=${n3(m.gainDb)}dB`, `adelay=${m.startMs}|${m.startMs}`, "asetpts=N/SR/TB", `apad=whole_dur=${n3(D)}`, `atrim=0:${n3(D)}`);
      const raw = `m${i}`;
      parts.push(`[${k}]${f.join(",")}[${m.duck && scNames.includes(`sc${i}`) ? `${raw}r` : raw}]`);
      if (m.duck && scNames.includes(`sc${i}`))
        parts.push(`[${raw}r][sc${i}]sidechaincompress=${DUCK}[${raw}]`);
      musLabels.push(raw);
    });
  const musOut = wantMusic ? mixBus(parts, "mus", musLabels, D) : null;

  const buses = [sfxOut, voOut, musOut].filter((x): x is string => x !== null);
  if (bus !== "full") {
    const only = buses[0];
    parts.push(`[${only}]atrim=0:${n3(D)}[final]`);
    return { inputs, graph: parts.join(";"), out: "final" };
  }

  parts.push(base("floor", D));
  parts.push(`[floor]${buses.map((b) => `[${b}]`).join("")}amix=inputs=${buses.length + 1}:normalize=0:duration=longest[sum]`);
  // fx `enable` is evaluated per audio frame; small frames keep span edges sample-tight.
  let cur = "sum";
  if (plan.fx.length) {
    parts.push(`[sum]asetnsamples=n=64:p=0[sumfine]`);
    cur = "sumfine";
  }
  plan.fx.forEach((f, i) => {
    const en = `enable='between(t,${n3(f.from)},${n3(f.to)})'`;
    const chain = f.kind === "silence" ? `volume=0:${en}` : `lowpass=f=6000:${en},volume=${n3(f.gainDb)}dB:${en}`;
    parts.push(`[${cur}]${chain}[fx${i}]`);
    cur = `fx${i}`;
  });
  parts.push(`[${cur}]atrim=0:${n3(D)},asetpts=PTS-STARTPTS[final]`);
  return { inputs, graph: parts.join(";"), out: "final" };
};

/** amix labels (plus a silent floor so the bus is always `D` long) into `name`. */
const mixBus = (parts: string[], name: string, labels: string[], D: number) => {
  parts.push(base(`${name}floor`, D));
  parts.push(
    `[${name}floor]${labels.map((l) => `[${l}]`).join("")}amix=inputs=${labels.length + 1}:normalize=0:duration=longest[${name}]`,
  );
  return name;
};

export interface Measured {
  input_i: string;
  input_tp: string;
  input_lra: string;
  input_thresh: string;
  target_offset: string;
}

export const loudnormProbe = `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:print_format=json`;

/** Pass-2 filter from pass-1 measurements. */
export const loudnormApply = (m: Measured) =>
  `loudnorm=I=${TARGET.I}:TP=${TARGET.TP}:LRA=${TARGET.LRA}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true:print_format=summary,aresample=48000`;

/** Last JSON object printed by loudnorm in ffmpeg's stderr. */
export const parseLoudnorm = (stderr: string): Measured => {
  const i = stderr.lastIndexOf("{");
  const j = stderr.indexOf("}", i);
  if (i < 0 || j < 0) throw new Error("loudnorm printed no measurements");
  const m = JSON.parse(stderr.slice(i, j + 1)) as Measured;
  if (!Number.isFinite(Number(m.input_i))) throw new Error("mix is silent: loudnorm cannot measure it");
  return m;
};

/**
 * "Linear" or "Dynamic" from loudnorm's pass-2 summary. ffmpeg falls back to
 * dynamic mode (a limiter on every peak) when the mix's true peak sits more
 * than `I - TP` (12.5 dB at the defaults) above its integrated loudness.
 */
export const parseNormType = (stderr: string) => stderr.match(/Normalization Type:\s*(\w+)/)?.[1] ?? null;

const ffmpeg = async (args: string[]) => {
  const p = Bun.spawn(["ffmpeg", "-hide_banner", "-nostats", "-y", ...args], { stdout: "pipe", stderr: "pipe" });
  const [stderr, code] = await Promise.all([new Response(p.stderr).text(), p.exited]);
  if (code !== 0) throw new Error(`ffmpeg failed:\n${stderr.split("\n").slice(-25).join("\n")}`);
  return stderr;
};

const inArgs = (g: ReturnType<typeof buildGraph>) => g.inputs.flatMap((f) => ["-i", f]);

const main = async () => {
  const argv = process.argv.slice(2);
  const get = (k: string) => (argv.indexOf(`--${k}`) >= 0 ? argv[argv.indexOf(`--${k}`) + 1] : undefined);
  const tlPath = argv.find((a) => !a.startsWith("--") && a !== get("out") && a !== get("stems"));
  const out = get("out");
  if (!tlPath || !out) throw new Error("usage: bun mix.ts timeline.json --out mix.wav [--stems dir]");
  if (!Bun.which("ffmpeg")) throw new Error("ffmpeg not found on PATH. Install it: see ../setup.md");
  const { tl, root } = loadTimeline(tlPath);
  const plan = planMix(tl, root);

  const stems = get("stems");
  if (stems) {
    mkdirSync(stems, { recursive: true });
    for (const bus of ["sfx", "vo", "music"] as const) {
      const g = buildGraph(plan, bus);
      await ffmpeg([...inArgs(g), "-filter_complex", g.graph, "-map", `[${g.out}]`, "-ar", "48000", join(stems, `${bus}.wav`)]);
    }
  }

  const g = buildGraph(plan);
  const pass1 = await ffmpeg([...inArgs(g), "-filter_complex", `${g.graph};[final]${loudnormProbe}[ln]`, "-map", "[ln]", "-f", "null", "-"]);
  const measured = parseLoudnorm(pass1);
  const pass2 = await ffmpeg([
    ...inArgs(g),
    "-filter_complex",
    `${g.graph};[final]${loudnormApply(measured)}[ln]`,
    "-map",
    "[ln]",
    "-ar",
    "48000",
    "-ac",
    "2",
    out,
  ]);
  const mode = parseNormType(pass2);
  console.log(`${out}  ${plan.duration}s  pass1 I=${measured.input_i} TP=${measured.input_tp}  -> target ${TARGET.I} LUFS, loudnorm ${mode ?? "?"}`);
  if (mode === "Dynamic")
    console.warn(
      `WARN loudnorm fell back to dynamic mode: pass1 peak ${measured.input_tp} dBTP is more than ${TARGET.TP - TARGET.I} dB above ${measured.input_i} LUFS, so peaks get limited. For linear gain, compress and level the VO or lower the loudest sfx (mix.md).`,
    );
};

if (import.meta.main)
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
