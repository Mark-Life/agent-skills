#!/usr/bin/env bun
/**
 * analyze — break any video into data: probe, loudness, scene cuts, silence,
 * black spans, contact sheets, sound onsets and a word-level transcript.
 * Use it on a reference the user sends. Install tools: ../setup.md
 *
 * Usage:
 *   bun analyze.ts <video> --out <dir> [--fps-sheet 2] [--no-transcript]
 *                  [--model <ggml.bin>] [--scene 0.2] [--no-onsets]
 *
 * Writes to <dir>: summary.md, summary.json, probe.json, loudness.json,
 * cuts.txt, silence.tsv, black.tsv, sheets/sheet_NNN.jpg (5x6 tiles with
 * timestamps), audio_16k.wav, audio_32k.wav, onsets.tsv, transcript.json
 * (whisper.cpp, one word per entry), hex.json (if Hex is installed).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  fraction,
  hasBin,
  parseBlack,
  parseEbur128,
  parseShowinfo,
  parseSilence,
  probe,
  requireBin,
  run,
  streamDuration,
  type Span,
} from "./lib/media.ts";

const HEX = "/Applications/Hex.app/Contents/MacOS/hex";
const DEFAULT_MODEL = join(homedir(), ".cache/whisper-cpp/ggml-small.en.bin");
const FONTS = [
  "/System/Library/Fonts/Menlo.ttc",
  "/System/Library/Fonts/Supplemental/Arial.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
  "/usr/share/fonts/dejavu/DejaVuSansMono.ttf",
];

export interface Word {
  start: number;
  end: number;
  text: string;
}

interface WhisperItem {
  text: string;
  offsets: { from: number; to: number };
}

/**
 * whisper.cpp `-ojf`/`-oj` JSON to words. A token without a leading space joins
 * the previous word ("Tab" + "man"); `[BLANK_AUDIO]`-style items are dropped.
 */
export const parseWhisperWords = (json: { transcription?: WhisperItem[] }) => {
  const words: Word[] = [];
  for (const i of json.transcription ?? []) {
    const text = i.text.trim();
    if (!text || /^[[(].*[\])]$/.test(text)) continue;
    const start = i.offsets.from / 1000;
    const end = i.offsets.to / 1000;
    const prev = words[words.length - 1];
    if (prev && !i.text.startsWith(" ")) {
      prev.text += text;
      prev.end = end;
    } else words.push({ start, end, text });
  }
  return words;
};

export const fmtSpans = (spans: Span[]) =>
  ["from_s\tto_s\tdur_s", ...spans.map((s) => `${s.from.toFixed(3)}\t${s.to.toFixed(3)}\t${(s.to - s.from).toFixed(3)}`)].join("\n") + "\n";

const hms = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export interface Summary {
  file: string;
  duration: number;
  video: string;
  audio: string;
  cuts: number[];
  silence: Span[];
  black: Span[];
  loudness: ReturnType<typeof parseEbur128> | null;
  sheets: number;
  onsets: number | null;
  words: Word[] | null;
  notes: string[];
}

export const renderSummary = (s: Summary) => {
  const l = s.loudness;
  const cutRate = s.duration ? (s.cuts.length / s.duration) * 10 : 0;
  const lines = [
    `# Analysis: ${s.file}`,
    "",
    `Duration ${s.duration.toFixed(2)} s. Video: ${s.video}. Audio: ${s.audio}.`,
    "",
    "| Item | Count | File |",
    "|---|---|---|",
    `| Scene cuts | ${s.cuts.length} (${cutRate.toFixed(1)} per 10 s) | cuts.txt |`,
    `| Silent spans | ${s.silence.length} | silence.tsv |`,
    `| Black spans | ${s.black.length} | black.tsv |`,
    `| Contact sheets | ${s.sheets} | sheets/ |`,
    `| Sound onsets | ${s.onsets ?? "skipped"} | onsets.tsv |`,
    `| Words | ${s.words ? s.words.length : "skipped"} | transcript.json |`,
    "",
    l
      ? `Loudness: ${l.integrated} LUFS integrated, LRA ${l.lra} LU, true peak ${l.truePeak} dBTP.`
      : "Loudness: no audio stream.",
  ];
  if (s.cuts.length) lines.push("", `Cuts at: ${s.cuts.slice(0, 40).map((c) => c.toFixed(2)).join(", ")}${s.cuts.length > 40 ? ", ..." : ""}`);
  if (s.silence.length) lines.push("", "Silence: " + s.silence.map((x) => `${hms(x.from)}-${hms(x.to)}`).join(", "));
  if (s.black.length) lines.push("", "Black: " + s.black.map((x) => `${hms(x.from)}-${hms(x.to)}`).join(", "));
  if (s.words?.length) lines.push("", "Transcript: " + s.words.map((w) => w.text).join(" "));
  if (s.notes.length) lines.push("", "Notes:", ...s.notes.map((n) => `- ${n}`));
  return lines.join("\n") + "\n";
};

const main = () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string" },
      "fps-sheet": { type: "string", default: "2" },
      "no-transcript": { type: "boolean", default: false },
      "no-onsets": { type: "boolean", default: false },
      model: { type: "string" },
      scene: { type: "string", default: "0.2" },
    },
  });
  const video = positionals[0];
  if (!video || !values.out) {
    console.error("usage: bun analyze.ts <video> --out <dir> [--fps-sheet 2] [--no-transcript] [--model path]");
    process.exit(2);
  }
  if (!existsSync(video)) throw new Error(`no such file: ${video}`);
  requireBin("ffmpeg");
  const out = resolve(values.out);
  mkdirSync(join(out, "sheets"), { recursive: true });
  const notes: string[] = [];
  const w = (name: string, data: string) => writeFileSync(join(out, name), data);

  const p = probe(video);
  w("probe.json", JSON.stringify(p, null, 2));
  const vs = p.streams.find((s) => s.codec_type === "video");
  const as = p.streams.find((s) => s.codec_type === "audio");
  const duration = Number.parseFloat(p.format.duration ?? "0");
  const fps = fraction(vs?.r_frame_rate);

  // Video pass: black spans, then scene cuts via showinfo (needs info loglevel).
  let cuts: number[] = [];
  let black: Span[] = [];
  if (vs) {
    const r = run("ffmpeg", [
      "-hide_banner", "-nostats", "-loglevel", "info", "-i", video, "-an",
      "-vf", `blackdetect=d=0.1:pix_th=0.10,select='gt(scene,${values.scene})',showinfo`,
      "-f", "null", "-",
    ]);
    black = parseBlack(r.stderr);
    cuts = parseShowinfo(r.stderr);
  }
  w("cuts.txt", cuts.map((c) => c.toFixed(3)).join("\n") + "\n");
  w("black.tsv", fmtSpans(black));

  // Audio pass: loudness and silence.
  let loudness: Summary["loudness"] = null;
  let silence: Span[] = [];
  if (as) {
    const r = run("ffmpeg", [
      "-hide_banner", "-nostats", "-i", video, "-vn",
      "-af", "ebur128=peak=true,silencedetect=noise=-50dB:d=0.3", "-f", "null", "-",
    ]);
    loudness = parseEbur128(r.stderr);
    silence = parseSilence(r.stderr, duration);
  }
  w("loudness.json", JSON.stringify(loudness, null, 2));
  w("silence.tsv", fmtSpans(silence));

  // Contact sheets: 5x6 tiles, timestamp drawn on every frame.
  let sheets = 0;
  if (vs) {
    const font = FONTS.find(existsSync);
    const fontArg = font ? `fontfile='${font}':` : "";
    const sheetFps = Number.parseFloat(values["fps-sheet"] as string);
    const vf = `fps=${sheetFps},scale=320:-2,drawtext=${fontArg}text='%{pts\\:hms}':x=6:y=h-th-6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6,tile=5x6`;
    const r = run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-an", "-vf", vf, "-q:v", "3", join(out, "sheets/sheet_%03d.jpg")]);
    if (r.code !== 0) notes.push(`contact sheets failed: ${r.stderr.trim().split("\n").pop()}`);
    sheets = Array.from(new Bun.Glob("sheet_*.jpg").scanSync(join(out, "sheets"))).length;
  }

  // Audio files: 16 kHz for whisper, 32 kHz for onset detection (keeps the high band).
  let onsets: number | null = null;
  let words: Word[] | null = null;
  if (as) {
    const wav16 = join(out, "audio_16k.wav");
    const wav32 = join(out, "audio_32k.wav");
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "16000", wav16]);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "32000", wav32]);

    if (values["no-onsets"]) notes.push("onsets skipped (--no-onsets)");
    else if (!hasBin("uv")) notes.push("onsets skipped: uv not found, see setup.md");
    else {
      const onsetsPy = join(import.meta.dir, "onsets.py");
      const r = run("uv", ["run", "--script", onsetsPy, wav32, join(out, "onsets.tsv")]);
      if (r.code !== 0) notes.push(`onsets failed: ${r.stderr.trim().split("\n").pop()}`);
      else onsets = Math.max(0, readLines(join(out, "onsets.tsv")) - 1);
    }

    const model = values.model ?? DEFAULT_MODEL;
    if (values["no-transcript"]) notes.push("transcript skipped (--no-transcript)");
    else if (!hasBin("whisper-cli")) notes.push("transcript skipped: whisper-cli not found, see setup.md");
    else if (!existsSync(model)) notes.push(`transcript skipped: model missing at ${model}, see setup.md`);
    else {
      const r = run("whisper-cli", ["-m", model, "-f", wav16, "-ml", "1", "-ojf", "-of", join(out, "transcript"), "-np"]);
      if (r.code !== 0) notes.push(`whisper failed: ${r.stderr.trim().split("\n").pop()}`);
      else words = parseWhisperWords(JSON.parse(readFileSync(join(out, "transcript.json"), "utf8")));
    }

    if (!values["no-transcript"] && existsSync(HEX)) {
      const r = run(HEX, ["transcribe", "--json", wav16]);
      if (r.code === 0) w("hex.json", r.stdout);
      else notes.push("Hex transcript failed");
    }
  }

  const summary: Summary = {
    file: video,
    duration,
    video: vs ? `${vs.codec_name} ${vs.width}x${vs.height} @ ${fps.toFixed(2)} fps` : "none",
    audio: as ? `${as.codec_name} ${as.sample_rate} Hz, ${as.channels} ch, ${streamDuration(p, "audio")?.toFixed(3)} s` : "none",
    cuts, silence, black, loudness, sheets, onsets, words, notes,
  };
  w("summary.json", JSON.stringify(summary, null, 2));
  w("summary.md", renderSummary(summary));
  console.log(renderSummary(summary));
};

const readLines = (path: string) => (existsSync(path) ? readFileSync(path, "utf8").trim().split("\n").length : 0);

if (import.meta.main) {
  try {
    main();
  } catch (e) {
    console.error(`analyze: ${(e as Error).message}`);
    process.exit(1);
  }
}
