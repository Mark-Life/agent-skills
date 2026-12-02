#!/usr/bin/env bun
/**
 * check — machine checks for a finished video against its timeline.json.
 * Prints a pass/fail table, exits 1 on any fail. Install tools: ../setup.md
 *
 * Usage:
 *   bun check.ts <video> --timeline timeline.json [--tolerance-frames 2]
 *                [--json] [--out <dir>] [--detector auto|librosa|rms]
 *                [--model <ggml.bin>] [--no-transcript]
 *
 * Checks:
 *   duration   video and audio streams equal within 1 frame and equal to timeline.duration
 *   loudness   integrated -14 +-1 LUFS, true peak <= -1.0 dBTP
 *   sfx        each event with `sfx` has an onset within +-tolerance frames of its sound start
 *              (riser and drone fade in: a miss is a warning, not a fail)
 *   silence    each fx `silence` span has max volume < -45 dB (video black there is a warning)
 *   vo         whisper transcript matches vo[].text, word overlap >= 0.8 per line
 *
 * Work files (audio wav, onsets.tsv) go to --out (default: <timeline dir>/check).
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadTimeline, sfxStart, type Timeline } from "./lib/timeline.ts";
import {
  hasBin,
  parseBlack,
  parseEbur128,
  parseMaxVolume,
  probe,
  requireBin,
  run,
  streamDuration,
  type Loudness,
  type Span,
} from "./lib/media.ts";
import { parseWhisperWords, type Word } from "./analyze.ts";

export type Status = "pass" | "fail" | "warn" | "skip";

export interface Row {
  check: string;
  status: Status;
  detail: string;
}

export const TARGET_LUFS = -14;
export const LUFS_TOLERANCE = 1;
export const MAX_TRUE_PEAK = -1.0;
export const SILENCE_MAX_DB = -45;
export const VO_MIN_OVERLAP = 0.8;

const row = (check: string, ok: boolean, detail: string): Row => ({ check, status: ok ? "pass" : "fail", detail });
const f3 = (n: number) => n.toFixed(3);

export const checkDurations = (video: number | null, audio: number | null, expected: number, fps: number): Row[] => {
  if (video === null) return [row("duration", false, "no video stream")];
  const frame = 1 / fps;
  const rows = [row("duration video", Math.abs(video - expected) <= frame, `${f3(video)} s vs timeline ${f3(expected)} s (limit ${f3(frame)})`)];
  if (audio === null) return [...rows, row("duration audio", false, "no audio stream")];
  rows.push(row("duration audio", Math.abs(audio - expected) <= frame, `${f3(audio)} s vs timeline ${f3(expected)} s (limit ${f3(frame)})`));
  rows.push(row("duration a/v", Math.abs(audio - video) <= frame, `diff ${f3(Math.abs(audio - video))} s`));
  return rows;
};

export const checkLoudness = (l: Loudness): Row[] => {
  const { integrated: i, truePeak: tp } = l;
  return [
    row("loudness", i !== null && Math.abs(i - TARGET_LUFS) <= LUFS_TOLERANCE, `${i} LUFS (target ${TARGET_LUFS} +-${LUFS_TOLERANCE})`),
    row("true peak", tp !== null && tp <= MAX_TRUE_PEAK, `${tp} dBTP (max ${MAX_TRUE_PEAK})`),
  ];
};

export interface Match {
  expected: number;
  onset: number | null;
  delta: number | null;
}

/** One-to-one nearest match: each onset serves one expected time, in order. */
export const matchOnsets = (expected: number[], onsets: number[], tol: number): Match[] => {
  const used = new Set<number>();
  return expected.map((e) => {
    let best = -1;
    onsets.forEach((o, i) => {
      if (used.has(i) || Math.abs(o - e) > tol) return;
      if (best < 0 || Math.abs(o - e) < Math.abs(onsets[best] - e)) best = i;
    });
    if (best < 0) return { expected: e, onset: null, delta: null };
    used.add(best);
    return { expected: e, onset: onsets[best], delta: onsets[best] - e };
  });
};

export const parseOnsetsTsv = (tsv: string) =>
  tsv.trim().split("\n").slice(1).map((l) => Number.parseFloat(l.split("\t")[0])).filter(Number.isFinite);

export interface Level {
  t: number;
  db: number;
}

/**
 * Fallback detector on a per-10 ms RMS curve: an onset is the first frame that
 * rises `riseDb` above the median of the 5 frames before it and sits above `floorDb`.
 */
export const onsetsFromLevels = (levels: Level[], riseDb = 8, floorDb = -55, refractory = 0.08) => {
  const out: number[] = [];
  for (let i = 1; i < levels.length; i++) {
    const prev = levels.slice(Math.max(0, i - 5), i).map((l) => l.db).sort((a, b) => a - b);
    const base = prev[Math.floor(prev.length / 2)];
    const last = out[out.length - 1];
    if (levels[i].db > floorDb && levels[i].db - base >= riseDb && (last === undefined || levels[i].t - last >= refractory)) out.push(levels[i].t);
  }
  return out;
};

export const parseAstatsLevels = (log: string): Level[] => {
  const levels: Level[] = [];
  let t = 0;
  for (const line of log.split("\n")) {
    const pt = line.match(/pts_time:([\d.]+)/);
    if (pt) t = Number.parseFloat(pt[1]);
    const rms = line.match(/RMS_level=(-?[\d.]+|-inf)/);
    if (rms) levels.push({ t, db: rms[1] === "-inf" ? -120 : Number.parseFloat(rms[1]) });
  }
  return levels;
};

/** Sounds that fade in from silence: no transient for an onset detector to find. */
export const SOFT_ATTACK = new Set(["riser", "drone"]);

export const checkSfx = (tl: Timeline, onsets: number[], tolFrames: number): Row[] => {
  const events = tl.events.filter((e) => e.sfx);
  if (!events.length) return [{ check: "sfx", status: "skip", detail: "no events with sfx" }];
  const tol = tolFrames / tl.fps;
  const matches = matchOnsets(events.map(sfxStart), onsets, tol);
  return events.map((e, i) => {
    const m = matches[i];
    const id = e.id ?? `t=${e.t}`;
    if (m.onset !== null) return row(`sfx ${id}`, true, `onset ${f3(m.onset)} s, delta ${((m.delta ?? 0) * 1000).toFixed(0)} ms (${e.sfx})`);
    if (SOFT_ATTACK.has(e.sfx!.replace(/_\d+$/, "")))
      return { check: `sfx ${id}`, status: "warn", detail: `no onset near ${f3(m.expected)} s: ${e.sfx} fades in, check by ear` };
    return row(`sfx ${id}`, false, `no onset within +-${f3(tol)} s of ${f3(m.expected)} s (${e.sfx})`);
  });
};

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

/** Spells 0..999999 the way a script writes it: 47 -> "forty seven". Larger numbers stay digits. */
export const spellNumber = (n: number): string => {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${spellNumber(n % 100)}` : ""}`;
  if (n < 1e6) return `${spellNumber(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${spellNumber(n % 1000)}` : ""}`;
  return String(n);
};

/** Lowercase words without punctuation; digits are spelled out, so whisper's "47" matches a script's "forty-seven". */
export const normalizeWords = (text: string) =>
  text
    .toLowerCase()
    .replace(/(\d),(?=\d{3})/g, "$1")
    .replace(/\d+/g, (d) => spellNumber(Number(d)))
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Share of script words found in the heard words (multiset, order ignored). */
export const wordOverlap = (script: string[], heard: string[]) => {
  if (!script.length) return 1;
  const pool = new Map<string, number>();
  for (const w of heard) pool.set(w, (pool.get(w) ?? 0) + 1);
  let hit = 0;
  for (const w of script) {
    const n = pool.get(w) ?? 0;
    if (n > 0) {
      hit++;
      pool.set(w, n - 1);
    }
  }
  return hit / script.length;
};

/** Words heard in [from, to]; the start and end margins absorb whisper timing jitter. */
export const wordsInWindow = (words: Word[], from: number, to: number) => words.filter((w) => w.start >= from && w.start <= to).map((w) => w.text);

export const checkVo = (tl: Timeline, words: Word[], lineSeconds: (id: string) => number | null): Row[] => {
  const vo = [...(tl.vo ?? [])].sort((a, b) => a.t - b.t);
  return vo.map((v, i) => {
    const dur = lineSeconds(v.id);
    const next = vo[i + 1]?.t ?? tl.duration;
    const end = (dur !== null ? v.t + dur : next) + 0.5;
    const heard = wordsInWindow(words, v.t - 0.5, end).flatMap(normalizeWords);
    const score = wordOverlap(normalizeWords(v.text), heard);
    return row(`vo ${v.id}`, score >= VO_MIN_OVERLAP, `overlap ${score.toFixed(2)} (min ${VO_MIN_OVERLAP}), heard "${heard.join(" ")}"`);
  });
};

const overlaps = (spans: Span[], from: number, to: number) => spans.some((s) => s.from < to && s.to > from);

const detectOnsets = (video: string, out: string, detector: string): { onsets: number[]; via: string } => {
  const wav = join(out, "audio_32k.wav");
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "32000", wav]);
  if (detector !== "rms" && hasBin("uv")) {
    const tsv = join(out, "onsets.tsv");
    const r = run("uv", ["run", "--script", join(import.meta.dir, "onsets.py"), wav, tsv, "--percentile", "0"]);
    if (r.code === 0) return { onsets: parseOnsetsTsv(readFileSync(tsv, "utf8")), via: "onsets.py" };
    if (detector === "librosa") throw new Error(`onsets.py failed: ${r.stderr.trim().split("\n").pop()}`);
  } else if (detector === "librosa") throw new Error("uv not found. Install it: see skills/video/make-video/setup.md");
  const r = run("ffmpeg", [
    "-hide_banner", "-nostats", "-i", wav,
    "-af", "asetnsamples=n=320,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-",
    "-f", "null", "-",
  ]);
  return { onsets: onsetsFromLevels(parseAstatsLevels(r.stdout)), via: "ffmpeg rms" };
};

const render = (rows: Row[]) => {
  const w = Math.max(...rows.map((r) => r.check.length));
  return rows.map((r) => `${r.status.toUpperCase().padEnd(4)}  ${r.check.padEnd(w)}  ${r.detail}`).join("\n");
};

const main = () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      timeline: { type: "string" },
      "tolerance-frames": { type: "string", default: "2" },
      json: { type: "boolean", default: false },
      out: { type: "string" },
      detector: { type: "string", default: "auto" },
      model: { type: "string" },
      "no-transcript": { type: "boolean", default: false },
    },
  });
  const video = positionals[0];
  if (!video || !values.timeline) {
    console.error("usage: bun check.ts <video> --timeline timeline.json [--tolerance-frames 2] [--json]");
    process.exit(2);
  }
  if (!existsSync(video)) throw new Error(`no such file: ${video}`);
  requireBin("ffmpeg");
  const { tl, root } = loadTimeline(values.timeline);
  const out = resolve(values.out ?? join(root, "check"));
  mkdirSync(out, { recursive: true });
  const p = probe(video);
  const rows: Row[] = [];

  rows.push(...checkDurations(streamDuration(p, "video"), streamDuration(p, "audio"), tl.duration, tl.fps));
  const hasAudio = p.streams.some((s) => s.codec_type === "audio");
  if (!hasAudio) {
    rows.push({ check: "audio", status: "fail", detail: "no audio stream: loudness, sfx, silence and vo checks not run" });
  } else {
    const ebur = run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
    rows.push(...checkLoudness(parseEbur128(ebur.stderr)));

    const { onsets, via } = detectOnsets(video, out, values.detector as string);
    rows.push(...checkSfx(tl, onsets, Number.parseFloat(values["tolerance-frames"] as string)).map((r) => ({ ...r, detail: `${r.detail} [${via}]` })));

    const black = parseBlack(run("ffmpeg", ["-hide_banner", "-nostats", "-i", video, "-an", "-vf", "blackdetect=d=0.1:pix_th=0.10", "-f", "null", "-"]).stderr);
    for (const f of (tl.fx ?? []).filter((x) => x.kind === "silence")) {
      const v = run("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(f.from), "-to", String(f.to), "-i", video, "-vn", "-af", "volumedetect", "-f", "null", "-"]);
      const max = parseMaxVolume(v.stderr);
      const name = `silence ${f.from}-${f.to}`;
      rows.push(row(name, max === null || max < SILENCE_MAX_DB, `max volume ${max === null ? "-inf" : max} dB (limit ${SILENCE_MAX_DB})`));
      if (!overlaps(black, f.from, f.to)) rows.push({ check: `black ${f.from}-${f.to}`, status: "warn", detail: "picture is not black during the silence span" });
    }

    if (!tl.vo?.length) rows.push({ check: "vo", status: "skip", detail: "no vo lines" });
    else if (values["no-transcript"]) rows.push({ check: "vo", status: "skip", detail: "--no-transcript" });
    else {
      const model = values.model ?? join(homedir(), ".cache/whisper-cpp/ggml-small.en.bin");
      if (!hasBin("whisper-cli") || !existsSync(model)) rows.push({ check: "vo", status: "skip", detail: `whisper-cli or model (${model}) missing: see skills/video/make-video/setup.md` });
      else {
        const wav16 = join(out, "audio_16k.wav");
        run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav16]);
        const r = run("whisper-cli", ["-m", model, "-f", wav16, "-ml", "1", "-ojf", "-of", join(out, "transcript"), "-np"]);
        if (r.code !== 0) rows.push({ check: "vo", status: "fail", detail: `whisper failed: ${r.stderr.trim().split("\n").pop()}` });
        else {
          const words = parseWhisperWords(JSON.parse(readFileSync(join(out, "transcript.json"), "utf8")));
          const lineSeconds = (id: string) => {
            const file = tl.vo?.find((v) => v.id === id)?.file;
            const path = file ? join(root, file) : null;
            return path && existsSync(path) ? Number.parseFloat(probe(path).format.duration ?? "") || null : null;
          };
          rows.push(...checkVo(tl, words, lineSeconds));
        }
      }
    }
  }

  const failed = rows.filter((r) => r.status === "fail").length;
  if (values.json) console.log(JSON.stringify({ ok: failed === 0, failed, rows }, null, 2));
  else console.log(`${render(rows)}\n\n${failed ? `FAIL: ${failed} check(s) failed` : "OK: all checks passed"}`);
  process.exit(failed ? 1 : 0);
};

if (import.meta.main) {
  try {
    main();
  } catch (e) {
    console.error(`check: ${(e as Error).message}`);
    process.exit(2);
  }
}
