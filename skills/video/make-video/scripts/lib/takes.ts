/**
 * Tier 1 (mlx-audio) command lines and take selection for tts.ts. Pure: no
 * file or process access. Voice and engine notes: ../../voice.md
 */
import type { Span } from "./media.ts";
import type { Voice } from "./timeline.ts";
import { normalizeWords } from "./words.ts";

export const KOKORO_MODEL = "mlx-community/Kokoro-82M-bf16";
export const QWEN3_MODEL = "mlx-community/Qwen3-TTS-12Hz-0.6B-CustomVoice-6bit";
/** Picked takes are leveled to this loudness, so lines sit even before the mix. */
export const TAKE_LUFS = -18;
/** A pause inside a take longer than this is dead air, not delivery. */
export const MAX_GAP = 0.9;

/** `mlx_audio.tts.generate` args (after `python`) for a tier 1 voice. */
export const mlxArgs = (text: string, voice: Voice, outDir: string, prefix: string, env: Record<string, string | undefined> = process.env) => {
  const common = ["--text", text, "--output_path", outDir, "--file_prefix", prefix, "--audio_format", "wav"];
  if (voice.engine === "qwen3")
    return [
      "-m", "mlx_audio.tts.generate",
      "--model", voice.model ?? env.QWEN3_MODEL ?? QWEN3_MODEL,
      "--voice", voice.voiceId ?? "ryan",
      "--lang_code", "en",
      ...(voice.instruct ? ["--instruct", voice.instruct] : []),
      ...common,
    ];
  const id = voice.voiceId ?? "af_heart";
  return ["-m", "mlx_audio.tts.generate", "--model", voice.model ?? env.KOKORO_MODEL ?? KOKORO_MODEL, "--voice", id, "--lang_code", id[0], ...common];
};

/** Trims silence at both ends (20 ms kept at the head, 80 ms at the tail) and cuts rumble. */
export const TRIM_ENDS = [
  "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02",
  "areverse",
  "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08",
  "afade=t=in:d=0.04",
  "areverse",
  "highpass=f=80",
].join(",");

/** Longest silence inside a take; spans that touch either end do not count. */
export const innerGap = (spans: Span[], seconds: number) =>
  Math.max(0, ...spans.filter((s) => s.from > 0.05 && s.to < seconds - 0.05).map((s) => s.to - s.from));

export interface Take {
  k: number;
  heard: string;
  seconds: number;
  gap: number;
}

/**
 * Why a take is rejected, or null when it is clean. The heard text must equal
 * the script once both are normalized and joined, so fillers ("Ah"), dropped
 * words and noise read as words all fail, while "every one" still matches "everyone".
 */
export const judgeTake = (script: string, t: Take) => {
  const flat = (s: string) => normalizeWords(s).join("");
  if (flat(t.heard) !== flat(script)) return `heard "${t.heard}"`;
  if (t.gap > MAX_GAP) return `${t.gap.toFixed(2)} s pause inside`;
  return null;
};

/** The clean take nearest the median length: drops rushed and dragged reads. Ties go to the earlier take. */
export const pickTake = <T extends Take>(clean: T[]) => {
  if (!clean.length) return null;
  const sorted = clean.map((t) => t.seconds).sort((a, b) => a - b);
  const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  return clean.reduce((best, t) => (Math.abs(t.seconds - mid) < Math.abs(best.seconds - mid) ? t : best));
};

export const COMPRESS = "acompressor=threshold=-24dB:ratio=3:attack=5:release=120:makeup=2";

/** Gain plus a peak limiter; `limit` is linear (0.5 = -6 dBFS). */
export const levelChain = (gainDb: number, limit: number) =>
  `volume=${gainDb.toFixed(2)}dB,alimiter=limit=${limit}:attack=2:release=40:level=disabled`;
