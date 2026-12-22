#!/usr/bin/env bun
/**
 * tts: one wav per timeline.vo line (48 kHz mono), written to `vo/<id>.wav`
 * next to the timeline. The path goes back into the timeline (`file`).
 * Word timings go to `vo/<id>.words.json` when available.
 *
 * Tiers (picked per line from timeline.voices[line.voice], or forced by --tier):
 *   0  macOS `say`. voiceId = say voice (Samantha). Free, instant, draft only.
 *   1  mlx-audio, local. voice.engine picks the model:
 *        kokoro (default)  voiceId = Kokoro voice (af_heart, am_michael).
 *        qwen3             voiceId = Qwen3-TTS speaker (ryan, vivian), voice.instruct = delivery prompt.
 *      voice.model overrides the mlx model id. Python from env MLX_AUDIO_PYTHON,
 *      else `uv run --with mlx-audio`.
 *   2  ElevenLabs with-timestamps. voiceId = voice id; voice.model defaults to
 *      eleven_multilingual_v2. Key: env ELEVENLABS_API_KEY, else ~/.agents/.env.local.
 *
 * Tools and install steps: ../setup.md. Schema: ../timeline.md.
 *
 * Usage:
 *   bun tts.ts timeline.json [--tier 0|1|2] [--only vo_01,vo_03] [--takes 3] [--dry-run]
 *
 * --takes N (tier 1 lines only): N takes per line, each trimmed at both ends and
 * transcribed with whisper. A take is clean when it says exactly the script and
 * has no pause over 0.9 s. The clean take nearest the median length wins and is
 * leveled to -18 LUFS. With no clean take, up to N more are made. Every take
 * stays in vo/takes/<id>_t<k>.wav. Needs whisper-cli and its model.
 *
 * Env: MLX_AUDIO_PYTHON, KOKORO_MODEL (default mlx-community/Kokoro-82M-bf16),
 *      QWEN3_MODEL (default mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-6bit),
 *      WHISPER_MODEL (default ~/.cache/whisper-cpp/ggml-small.en.bin; tier 0/1 word timings).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, platform, tmpdir } from "node:os";
import { basename, join, relative } from "node:path";
import { parseEbur128, parseSilence } from "./lib/media.ts";
import { COMPRESS, innerGap, judgeTake, levelChain, mlxArgs, pickTake, TAKE_LUFS, TRIM_ENDS } from "./lib/takes.ts";
import { loadTimeline, type Voice, type VoLine } from "./lib/timeline.ts";

export interface Word {
  word: string;
  start: number;
  end: number;
}

export interface Alignment {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
}

// ---------- pure logic ----------

/** Groups per-character timings into words, splitting on whitespace. */
export const wordsFromAlignment = (a: Alignment) => {
  const words: Word[] = [];
  let cur: Word | null = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      cur = null;
      return;
    }
    const s = a.character_start_times_seconds[i];
    const e = a.character_end_times_seconds[i];
    if (!cur) {
      cur = { word: ch, start: s, end: e };
      words.push(cur);
    } else {
      cur.word += ch;
      cur.end = e;
    }
  });
  return words.filter((w) => !isTag(w.word));
};

/** ElevenLabs audio tags (`[sighs]`) and whisper markers (`*Sigh*`, `(laughs)`) are not spoken words. */
export const isTag = (w: string) => /^(\[.*\]|\(.*\)|\*.*\*)[.,!?]*$/.test(w);

/** whisper-cli `-ojf -ml 1` JSON to words. Drops empty and bracketed entries. */
export const wordsFromWhisper = (json: {
  transcription: { text: string; offsets: { from: number; to: number } }[];
}) =>
  json.transcription
    .map((t) => ({ word: t.text.trim(), start: t.offsets.from / 1000, end: t.offsets.to / 1000 }))
    .filter((w) => w.word && !isTag(w.word));

/** Parses KEY=value lines: optional `export`, optional quotes, `#` comments. */
export const parseEnvFile = (src: string) => {
  const out: Record<string, string> = {};
  for (const raw of src.split("\n")) {
    const m = raw.trim().match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m || raw.trim().startsWith("#")) continue;
    let v = m[2].trim();
    const q = v.match(/^(["'])(.*)\1/);
    v = q ? q[2] : v.replace(/\s+#.*$/, "");
    out[m[1]] = v;
  }
  return out;
};

/** Models without request stitching get no neighbour text (eleven_v3). */
export const supportsContext = (model: string) => model !== "eleven_v3";

/** Text of the nearest earlier/later line that uses the same voice. */
export const neighbours = (lines: VoLine[], i: number) => {
  const voice = lines[i].voice;
  const prev = lines.slice(0, i).reverse().find((l) => l.voice === voice);
  const next = lines.slice(i + 1).find((l) => l.voice === voice);
  return { previous_text: prev?.text, next_text: next?.text };
};

export const elevenBody = (line: VoLine, voice: Voice, lines: VoLine[], i: number) => {
  const model_id = voice.model ?? "eleven_multilingual_v2";
  return {
    text: line.text,
    model_id,
    ...(supportsContext(model_id) ? neighbours(lines, i) : {}),
  };
};

/**
 * A line overruns when it ends after the next line (by `t`) starts, or, when
 * `filmEnd` is given, after the film ends (reported with nextId "end").
 */
export const overruns = (lines: VoLine[], durations: Record<string, number>, filmEnd?: number) => {
  const sorted = [...lines].sort((a, b) => a.t - b.t);
  const res: { id: string; end: number; nextId: string; nextT: number }[] = [];
  sorted.forEach((l, i) => {
    const next = sorted[i + 1];
    const d = durations[l.id];
    if (d === undefined) return;
    if (next && l.t + d > next.t) res.push({ id: l.id, end: l.t + d, nextId: next.id, nextT: next.t });
    else if (!next && filmEnd !== undefined && l.t + d > filmEnd) res.push({ id: l.id, end: l.t + d, nextId: "end", nextT: filmEnd });
  });
  return res;
};

export const parseArgs = (argv: string[]) => {
  const flags = { tier: undefined as 0 | 1 | 2 | undefined, only: undefined as string[] | undefined, takes: undefined as number | undefined, dryRun: false };
  const pos: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--tier") {
      const n = Number(argv[++i]);
      if (n !== 0 && n !== 1 && n !== 2) throw new Error("--tier must be 0, 1 or 2");
      flags.tier = n;
    } else if (a === "--takes") {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1) throw new Error("--takes must be a whole number of 1 or more");
      flags.takes = n;
    } else if (a === "--only") flags.only = (argv[++i] ?? "").split(",").filter(Boolean);
    else if (a === "--dry-run") flags.dryRun = true;
    else if (a.startsWith("--")) throw new Error(`unknown flag ${a}`);
    else pos.push(a);
  }
  if (pos.length !== 1) throw new Error("usage: bun tts.ts timeline.json [--tier 0|1|2] [--only a,b] [--takes N] [--dry-run]");
  return { path: pos[0], ...flags };
};

// ---------- I/O ----------

const run = async (cmd: string[], what: string, setup = "../setup.md") => {
  let proc;
  try {
    proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  } catch {
    throw new Error(`${cmd[0]} not found (needed for ${what}). Install: ${setup}`);
  }
  const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  if (code !== 0) throw new Error(`${cmd[0]} failed (${code}) for ${what}:\n${err.slice(-1500)}`);
  return out;
};

/** Like `run`, and returns stderr too: ffmpeg filters log there. */
const runAll = async (cmd: string[]) => {
  const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe" });
  const [out, err] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
  return { out, err };
};

/** Leading silence is trimmed (20 ms kept) so the line's `t` is where speech starts. */
export const TRIM_HEAD = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02";

const toWav = (src: string, dest: string, trimHead = false) =>
  run(
    ["ffmpeg", "-y", "-loglevel", "error", "-i", src, ...(trimHead ? ["-af", TRIM_HEAD] : []), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", dest],
    "wav conversion",
  );

const duration = async (file: string) =>
  Number((await run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], "duration probe")).trim());

const whisperModel = () => process.env.WHISPER_MODEL ?? join(homedir(), ".cache/whisper-cpp/ggml-small.en.bin");
const hasWhisper = () => existsSync(whisperModel()) && Boolean(Bun.which("whisper-cli"));

const whisperWords = async (wav: string, tmp: string) => {
  const model = whisperModel();
  if (!hasWhisper()) return null;
  const a16 = join(tmp, "a16.wav");
  await run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ar", "16000", "-ac", "1", a16], "whisper input");
  const base = join(tmp, "w");
  await run(["whisper-cli", "-m", model, "-f", a16, "-ojf", "-of", base, "-ml", "1", "-sow", "-np"], "word timings");
  return wordsFromWhisper(JSON.parse(readFileSync(`${base}.json`, "utf8")));
};

const say = async (line: VoLine, voice: Voice, tmp: string, out: string) => {
  if (platform() !== "darwin") throw new Error("tier 0 needs macOS `say`. Use tier 1 or 2; install: ../setup.md");
  const aiff = join(tmp, "say.aiff");
  await run(["say", ...(voice.voiceId ? ["-v", voice.voiceId] : []), "-o", aiff, line.text], "tier 0 (say)");
  await toWav(aiff, out, true);
  return whisperWords(out, tmp);
};

const mlxCmd = (args: string[]) => {
  const py = process.env.MLX_AUDIO_PYTHON;
  return py ? [py, ...args] : ["uv", "run", "--with", "mlx-audio", "--with", "misaki[en]", "--with", "spacy", "--with", "num2words", "python", ...args];
};

/** One raw mlx-audio take in `dir`; returns its path. */
const mlxTake = async (line: VoLine, voice: Voice, dir: string, prefix: string) => {
  const engine = voice.engine ?? "kokoro";
  await run(mlxCmd(mlxArgs(line.text, voice, dir, prefix)), `tier 1 (mlx-audio ${engine})`);
  const made = readdirSync(dir).filter((f) => f.startsWith(`${prefix}_`) && f.endsWith(".wav")).sort();
  if (!made.length) throw new Error(`mlx-audio wrote no wav for ${engine}. See ../setup.md (Kokoro needs misaki[en], spacy, num2words, en_core_web_sm)`);
  return join(dir, made[0]);
};

const mlx = async (line: VoLine, voice: Voice, tmp: string, out: string) => {
  await toWav(await mlxTake(line, voice, tmp, "k"), out, true);
  return whisperWords(out, tmp);
};

const lufs = async (wav: string) =>
  parseEbur128((await runAll(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "ebur128=peak=true", "-f", "null", "-"])).err).integrated ?? -70;

/** Compress, then gain to TAKE_LUFS under a -6 dBFS limiter; a line the limiter holds back gets a -3 dBFS ceiling. */
const level = async (src: string, dest: string, tmp: string) => {
  const comp = join(tmp, "comp.wav");
  await run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af", COMPRESS, "-c:a", "pcm_s16le", comp], "leveling");
  const gain = TAKE_LUFS - (await lufs(comp));
  const pass = async (g: number, limit: number) => {
    await run(["ffmpeg", "-y", "-loglevel", "error", "-i", comp, "-af", levelChain(g, limit), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", dest], "leveling");
    return lufs(dest);
  };
  const got = await pass(gain, 0.5);
  return got < TAKE_LUFS - 0.5 ? pass(gain + (TAKE_LUFS - got), 0.708) : got;
};

/** Generate, trim, transcribe and measure take `k`, kept as vo/takes/<id>_t<k>.wav. */
const makeTake = async (line: VoLine, voice: Voice, k: number, tmp: string, takesDir: string) => {
  const raw = await mlxTake(line, voice, tmp, `t${k}`);
  const file = join(takesDir, `${line.id}_t${k}.wav`);
  await run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", TRIM_ENDS, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", file], "take trim");
  const words = (await whisperWords(file, tmp)) ?? [];
  const seconds = await duration(file);
  const sil = (await runAll(["ffmpeg", "-hide_banner", "-nostats", "-i", file, "-af", "silencedetect=n=-40dB:d=0.1", "-f", "null", "-"])).err;
  return { k, file, words, heard: words.map((w) => w.word).join(" "), seconds, gap: innerGap(parseSilence(sil, seconds), seconds) };
};

/** `n` takes (up to `2n` when none is clean), pick one, level it into `out`. */
const takes = async (line: VoLine, voice: Voice, n: number, tmp: string, out: string, takesDir: string) => {
  const made: Awaited<ReturnType<typeof makeTake>>[] = [];
  for (let k = 1; k <= 2 * n; k++) {
    const t = await makeTake(line, voice, k, tmp, takesDir);
    made.push(t);
    console.log(`  ${line.id} t${k}  ${t.seconds.toFixed(2)} s  ${judgeTake(line.text, t) ?? "clean"}`);
    const pick = k >= n ? pickTake(made.filter((x) => !judgeTake(line.text, x))) : null;
    if (pick) {
      const got = await level(pick.file, out, tmp);
      console.log(`  ${line.id} picked t${pick.k}, leveled to ${got.toFixed(1)} LUFS`);
      return pick.words;
    }
  }
  throw new Error(`${line.id}: no clean take in ${2 * n} tries (takes in vo/takes/). Reword the line or change the voice's instruct.`);
};

export const elevenKey = () => {
  const env = process.env.ELEVENLABS_API_KEY;
  if (env) return env;
  const f = join(homedir(), ".agents/.env.local");
  const k = existsSync(f) ? parseEnvFile(readFileSync(f, "utf8")).ELEVENLABS_API_KEY : undefined;
  if (!k) throw new Error("ELEVENLABS_API_KEY not set (env or ~/.agents/.env.local). See ../setup.md");
  return k;
};

const eleven = async (lines: VoLine[], i: number, voice: Voice, tmp: string, out: string) => {
  if (!voice.voiceId) throw new Error(`voice for ${lines[i].id} needs voiceId for tier 2`);
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": elevenKey(), "content-type": "application/json" },
      body: JSON.stringify(elevenBody(lines[i], voice, lines, i)),
    },
  );
  if (!res.ok) throw new Error(`ElevenLabs ${res.status} for ${lines[i].id}: ${(await res.text()).slice(0, 400)}`);
  const j = (await res.json()) as { audio_base64: string; alignment?: Alignment; normalized_alignment?: Alignment };
  const mp3 = join(tmp, "el.mp3");
  writeFileSync(mp3, Buffer.from(j.audio_base64, "base64"));
  await toWav(mp3, out);
  const al = j.alignment ?? j.normalized_alignment;
  return al ? wordsFromAlignment(al) : null;
};

export const main = async (argv: string[]) => {
  const args = parseArgs(argv);
  const { tl, root } = loadTimeline(args.path);
  const lines = tl.vo ?? [];
  const chosen = lines.filter((l) => !args.only || args.only.includes(l.id));
  if (args.only) {
    const missing = args.only.filter((id) => !lines.some((l) => l.id === id));
    if (missing.length) throw new Error(`unknown vo id: ${missing.join(", ")}`);
  }
  if (!chosen.length) throw new Error("no vo lines to generate");

  const tierOf = (l: VoLine) => args.tier ?? tl.voices![l.voice].tier;
  if (args.dryRun) {
    for (const l of chosen) {
      const v = tl.voices![l.voice];
      const engine = tierOf(l) === 1 ? ` ${v.engine ?? "kokoro"}` : "";
      console.log(`${l.id}  t=${l.t}  tier ${tierOf(l)}${engine}  voice ${v.voiceId ?? "-"}  ${l.text.length} chars  -> vo/${l.id}.wav`);
    }
    console.log(`dry run: ${chosen.length} lines, ${chosen.reduce((n, l) => n + l.text.length, 0)} chars, nothing generated`);
    return;
  }

  mkdirSync(join(root, "vo"), { recursive: true });
  const takesDir = join(root, "vo", "takes");
  if (args.takes) {
    if (!hasWhisper()) throw new Error(`--takes needs whisper-cli and ${whisperModel()} to check each take. Install: ../setup.md`);
    mkdirSync(takesDir, { recursive: true });
  }
  const durations: Record<string, number> = {};
  // Existing files count toward overrun checks for lines skipped by --only.
  for (const l of lines) {
    const f = l.file ? join(root, l.file) : "";
    if (f && existsSync(f)) durations[l.id] = await duration(f);
  }
  for (const l of chosen) {
    const idx = lines.indexOf(l);
    const base = tl.voices![l.voice];
    const voice: Voice = args.tier === undefined ? base : { ...base, tier: args.tier };
    const rel = `vo/${l.id}.wav`;
    const out = join(root, rel);
    const tmp = mkdtempSync(join(tmpdir(), "tts-"));
    try {
      const words =
        voice.tier === 0
          ? await say(l, voice, tmp, out)
          : voice.tier === 1
            ? args.takes
              ? await takes(l, voice, args.takes, tmp, out, takesDir)
              : await mlx(l, voice, tmp, out)
            : await eleven(lines, idx, voice, tmp, out);
      if (words) writeFileSync(join(root, "vo", `${l.id}.words.json`), JSON.stringify(words, null, 2) + "\n");
      l.file = rel;
      durations[l.id] = await duration(out);
      console.log(`${l.id}  tier ${voice.tier}  ${durations[l.id].toFixed(2)} s  ${words ? words.length + " words" : "no word timings"}  ${relative(process.cwd(), out)}`);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  }
  writeFileSync(args.path, JSON.stringify(tl, null, 2) + "\n");
  for (const o of overruns(lines, durations, tl.duration))
    console.warn(
      o.nextId === "end"
        ? `WARN ${o.id} ends at ${o.end.toFixed(2)} s, after the film ends at ${o.nextT} s`
        : `WARN ${o.id} ends at ${o.end.toFixed(2)} s, after ${o.nextId} starts at ${o.nextT} s`,
    );
};

if (import.meta.main) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(`tts: ${e instanceof Error ? e.message : e}`);
    process.exit(1);
  });
}
