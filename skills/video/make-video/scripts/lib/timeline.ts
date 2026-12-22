/**
 * timeline.json loader shared by sfx/tts/mix/check. Schema: ../../timeline.md
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

export interface TimelineEvent {
  t: number;
  id?: string;
  kind?: string;
  sfx?: string;
  lead?: number;
  gain?: number;
  pan?: number;
  x?: number;
  y?: number;
}

export interface VoLine {
  id: string;
  t: number;
  voice: string;
  text: string;
  file?: string;
}

export const ENGINES = ["kokoro", "qwen3"] as const;

export interface Voice {
  tier: 0 | 1 | 2;
  voiceId?: string;
  /** Tier 1 engine; default kokoro. */
  engine?: (typeof ENGINES)[number];
  /** Tier 1: mlx model id. Tier 2: ElevenLabs model id. */
  model?: string;
  /** Qwen3-TTS delivery prompt (`--instruct`). */
  instruct?: string;
}

export interface MusicCue {
  file: string;
  in: number;
  out: number;
  offset?: number;
  gain?: number;
  duck?: boolean;
  fadeIn?: number;
  fadeOut?: number;
}

export interface FxSpan {
  kind: "muffle" | "silence";
  from: number;
  to: number;
  gain?: number;
}

export interface Timeline {
  fps: number;
  width: number;
  height: number;
  duration: number;
  events: TimelineEvent[];
  vo?: VoLine[];
  voices?: Record<string, Voice>;
  music?: MusicCue[];
  fx?: FxSpan[];
}

export const DEFAULT_SFX_GAIN = -12;

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Returns a list of human-readable problems; empty means valid. */
export const validate = (tl: Timeline) => {
  const errs: string[] = [];
  for (const k of ["fps", "width", "height", "duration"] as const)
    if (!isNum(tl[k]) || tl[k] <= 0) errs.push(`${k} must be a positive number`);
  if (!Array.isArray(tl.events)) errs.push("events must be an array");
  (tl.events ?? []).forEach((e, i) => {
    if (!isNum(e.t) || e.t < 0 || e.t > tl.duration) errs.push(`events[${i}].t out of range: ${e.t}`);
    if (e.pan !== undefined && (!isNum(e.pan) || Math.abs(e.pan) > 1)) errs.push(`events[${i}].pan must be in -1..1`);
  });
  (tl.vo ?? []).forEach((v, i) => {
    if (!v.text) errs.push(`vo[${i}] has no text`);
    if (!tl.voices?.[v.voice]) errs.push(`vo[${i}].voice "${v.voice}" missing from voices`);
  });
  for (const [name, v] of Object.entries(tl.voices ?? {}))
    if (v.engine !== undefined && !ENGINES.includes(v.engine)) errs.push(`voices.${name}.engine must be one of ${ENGINES.join(", ")}`);
  (tl.music ?? []).forEach((m, i) => {
    if (!(m.out > m.in)) errs.push(`music[${i}] out must be after in`);
  });
  (tl.fx ?? []).forEach((f, i) => {
    if (!(f.to > f.from)) errs.push(`fx[${i}] to must be after from`);
  });
  return errs;
};

export const loadTimeline = (path: string) => {
  const tl = JSON.parse(readFileSync(path, "utf8")) as Timeline;
  const errs = validate(tl);
  if (errs.length) throw new Error(`invalid ${path}:\n  ${errs.join("\n  ")}`);
  return { tl, root: dirname(resolve(path)) };
};

/** Explicit pan wins; otherwise derive from x; otherwise centre. */
export const panOf = (e: TimelineEvent, width: number) => {
  if (isNum(e.pan)) return e.pan;
  if (isNum(e.x)) return Math.max(-0.6, Math.min(0.6, (e.x / width - 0.5) * 1.2));
  return 0;
};

/** Sound start on the output timeline: `t - lead`, never below 0. */
export const sfxStart = (e: TimelineEvent) => Math.max(0, e.t - (e.lead ?? 0));

/**
 * `sfx/<name>.wav`, or one of `sfx/<name>_1.wav`…`_N.wav` chosen by the
 * event's index so repeats rotate deterministically. Null if nothing exists.
 */
export const resolveSfx = (root: string, name: string, index: number) => {
  const variants: string[] = [];
  for (let n = 1; existsSync(join(root, "sfx", `${name}_${n}.wav`)); n++)
    variants.push(join(root, "sfx", `${name}_${n}.wav`));
  if (variants.length) return variants[index % variants.length];
  const single = join(root, "sfx", `${name}.wav`);
  return existsSync(single) ? single : null;
};
