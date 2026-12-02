/**
 * Shared ffmpeg/ffprobe helpers for analyze.ts and check.ts: process runner,
 * binary checks, and pure parsers for ffmpeg filter logs. Install: ../../setup.md
 */
import { spawnSync } from "node:child_process";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface Span {
  from: number;
  to: number;
}

export interface Loudness {
  integrated: number | null;
  lra: number | null;
  truePeak: number | null;
}

export const run = (cmd: string, args: string[]): RunResult => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 29 });
  return { code: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
};

export const hasBin = (name: string) => run("which", [name]).code === 0;

/** Throws a message that points the agent at setup.md. */
export const requireBin = (name: string) => {
  if (!hasBin(name)) throw new Error(`${name} not found on PATH. Install it: see skills/video/make-video/setup.md`);
};

const num = (s: string | undefined) => (s === undefined ? null : Number.parseFloat(s));

/** Spans from `silencedetect` stderr. An open span closes at `duration`. */
export const parseSilence = (log: string, duration: number): Span[] => {
  const spans: Span[] = [];
  let open: number | null = null;
  for (const line of log.split("\n")) {
    const s = line.match(/silence_start:\s*(-?[\d.]+)/);
    if (s) open = Math.max(0, Number.parseFloat(s[1]));
    const e = line.match(/silence_end:\s*(-?[\d.]+)/);
    if (e && open !== null) {
      spans.push({ from: open, to: Number.parseFloat(e[1]) });
      open = null;
    }
  }
  if (open !== null) spans.push({ from: open, to: duration });
  return spans;
};

/** Spans from `blackdetect` stderr. */
export const parseBlack = (log: string): Span[] =>
  [...log.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => ({
    from: Number.parseFloat(m[1]),
    to: Number.parseFloat(m[2]),
  }));

/** Cut times from `showinfo` stderr (`pts_time:`). */
export const parseShowinfo = (log: string) =>
  [...log.matchAll(/Parsed_showinfo\S*\s*@\s*\S+\]\s+n:\s*\d+.*?pts_time:\s*([\d.]+)/g)].map((m) => Number.parseFloat(m[1]));

/** Summary block of the `ebur128` filter (needs `peak=true` for true peak). */
export const parseEbur128 = (log: string): Loudness => {
  const tail = log.slice(log.lastIndexOf("Summary:"));
  return {
    integrated: num(tail.match(/I:\s+(-?[\d.]+)\s+LUFS/)?.[1]),
    lra: num(tail.match(/LRA:\s+(-?[\d.]+)\s+LU\b/)?.[1]),
    truePeak: num(tail.match(/Peak:\s+(-?[\d.]+)\s+dBFS/)?.[1]),
  };
};

/** `max_volume` in dB from `volumedetect` stderr; null when absent. */
export const parseMaxVolume = (log: string) => num(log.match(/max_volume:\s*(-?[\d.]+|-inf)\s*dB/)?.[1]);

export interface ProbeStream {
  codec_type: string;
  codec_name?: string;
  width?: number;
  height?: number;
  r_frame_rate?: string;
  duration?: string;
  sample_rate?: string;
  channels?: number;
}

export interface Probe {
  format: { duration?: string; size?: string; bit_rate?: string; format_name?: string };
  streams: ProbeStream[];
}

export const probe = (path: string): Probe => {
  requireBin("ffprobe");
  const r = run("ffprobe", ["-v", "error", "-show_format", "-show_streams", "-of", "json", path]);
  if (r.code !== 0) throw new Error(`ffprobe failed on ${path}: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout) as Probe;
};

export const fraction = (s: string | undefined) => {
  const [a, b] = (s ?? "0/1").split("/").map(Number);
  return b ? a / b : a;
};

export const streamDuration = (p: Probe, type: "video" | "audio") => {
  const s = p.streams.find((x) => x.codec_type === type);
  return s?.duration ? Number.parseFloat(s.duration) : null;
};
