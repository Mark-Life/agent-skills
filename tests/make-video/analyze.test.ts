import { describe, expect, test } from "bun:test";
import { fmtSpans, parseWhisperWords, renderSummary, type Summary } from "../../skills/video/make-video/scripts/analyze.ts";
import {
  parseBlack,
  parseEbur128,
  parseMaxVolume,
  parseShowinfo,
  parseSilence,
} from "../../skills/video/make-video/scripts/lib/media.ts";

describe("ffmpeg log parsers", () => {
  test("silence closes an open span at the duration", () => {
    const log = "[silencedetect @ 0x1] silence_start: 0\n[silencedetect @ 0x1] silence_end: 1.5 | silence_duration: 1.5\n[silencedetect @ 0x1] silence_start: 9.2\n";
    expect(parseSilence(log, 10)).toEqual([{ from: 0, to: 1.5 }, { from: 9.2, to: 10 }]);
  });
  test("black spans", () => {
    expect(parseBlack("[blackdetect @ 0x2] black_start:0 black_end:1.8 black_duration:1.8\n")).toEqual([{ from: 0, to: 1.8 }]);
  });
  test("showinfo cut times", () => {
    const log = "[Parsed_showinfo_2 @ 0x3] n:   0 pts:  181800 pts_time:3.03 pos: 5\n[Parsed_showinfo_2 @ 0x3] n:   1 pts:  202800 pts_time:3.38 pos: 9\n";
    expect(parseShowinfo(log)).toEqual([3.03, 3.38]);
  });
  test("ebur128 summary", () => {
    const log = "x\n[Parsed_ebur128_0 @ 0x4] Summary:\n\n  Integrated loudness:\n    I:         -15.2 LUFS\n    Threshold: -25.6 LUFS\n\n  Loudness range:\n    LRA:         8.5 LU\n\n  True peak:\n    Peak:       -1.6 dBFS\n";
    expect(parseEbur128(log)).toEqual({ integrated: -15.2, lra: 8.5, truePeak: -1.6 });
  });
  test("volumedetect max", () => {
    expect(parseMaxVolume("[Parsed_volumedetect_0 @ 0x5] max_volume: -45.3 dB\n")).toBe(-45.3);
    expect(parseMaxVolume("nothing")).toBeNull();
  });
});

describe("whisper words", () => {
  const item = (text: string, from: number, to: number) => ({ text, offsets: { from, to } });
  test("joins sub-word tokens and punctuation, drops blanks", () => {
    const words = parseWhisperWords({
      transcription: [item("", 0, 1000), item(" Tab", 1000, 1500), item("man", 1500, 2000), item(",", 2000, 2100), item(" [BLANK_AUDIO]", 2100, 3000), item(" go", 3000, 3400)],
    });
    expect(words).toEqual([{ start: 1, end: 2.1, text: "Tabman," }, { start: 3, end: 3.4, text: "go" }]);
  });
});

describe("summary", () => {
  const s: Summary = {
    file: "a.mp4", duration: 10, video: "h264 1280x720 @ 30.00 fps", audio: "aac", cuts: [1, 2], silence: [{ from: 0, to: 1 }],
    black: [], loudness: { integrated: -14, lra: 2, truePeak: -1.5 }, sheets: 1, onsets: 5, words: null, notes: ["x skipped"],
  };
  test("lists counts and notes", () => {
    const md = renderSummary(s);
    expect(md).toContain("| Scene cuts | 2 (2.0 per 10 s) | cuts.txt |");
    expect(md).toContain("| Words | skipped | transcript.json |");
    expect(md).toContain("- x skipped");
  });
  test("tsv header and rows", () => {
    expect(fmtSpans([{ from: 0, to: 1.5 }])).toBe("from_s\tto_s\tdur_s\n0.000\t1.500\t1.500\n");
  });
});
