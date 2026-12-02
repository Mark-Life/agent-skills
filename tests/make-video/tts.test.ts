import { describe, expect, test } from "bun:test";
import {
  elevenBody,
  isTag,
  neighbours,
  overruns,
  parseArgs,
  parseEnvFile,
  wordsFromAlignment,
  wordsFromWhisper,
} from "../../skills/video/make-video/scripts/tts.ts";

const lines = [
  { id: "a", t: 0, voice: "n", text: "One." },
  { id: "b", t: 2, voice: "m", text: "Two." },
  { id: "c", t: 4, voice: "n", text: "Three." },
];

describe("tts pure logic", () => {
  test("alignment to words", () => {
    const chars = [..."Hi you"];
    const s = chars.map((_, i) => i * 0.1);
    const e = chars.map((_, i) => i * 0.1 + 0.1);
    const w = wordsFromAlignment({ characters: chars, character_start_times_seconds: s, character_end_times_seconds: e });
    expect(w.map((x) => x.word)).toEqual(["Hi", "you"]);
    expect(w[0]).toEqual({ word: "Hi", start: 0, end: 0.2 });
    expect(w[1].start).toBeCloseTo(0.3);
  });
  test("whisper words skip empties", () => {
    const w = wordsFromWhisper({
      transcription: [
        { text: "", offsets: { from: 0, to: 10 } },
        { text: " Meet", offsets: { from: 100, to: 400 } },
        { text: "[BLANK_AUDIO]", offsets: { from: 400, to: 500 } },
      ],
    });
    expect(w).toEqual([{ word: "Meet", start: 0.1, end: 0.4 }]);
  });
  test("env file parsing", () => {
    const e = parseEnvFile('# c\nexport A="x y"\nB=\'z\'\nC=plain # note\nbad line');
    expect(e).toEqual({ A: "x y", B: "z", C: "plain" });
  });
  test("neighbours use same voice only", () => {
    expect(neighbours(lines, 0)).toEqual({ previous_text: undefined, next_text: "Three." });
    expect(neighbours(lines, 2).previous_text).toBe("One.");
  });
  test("v3 body has no context, v2 has", () => {
    expect(elevenBody(lines[0], { tier: 2, model: "eleven_v3" }, lines, 0)).toEqual({ text: "One.", model_id: "eleven_v3" });
    expect(elevenBody(lines[2], { tier: 2 }, lines, 2)).toMatchObject({ model_id: "eleven_multilingual_v2", previous_text: "One." });
  });
  test("overruns", () => {
    const o = overruns(lines, { a: 2.5, b: 1, c: 9 });
    expect(o).toEqual([{ id: "a", end: 2.5, nextId: "b", nextT: 2 }]);
  });
  test("overruns past the film end", () => {
    const o = overruns(lines, { a: 1, b: 1, c: 9 }, 12);
    expect(o).toEqual([{ id: "c", end: 13, nextId: "end", nextT: 12 }]);
    expect(overruns(lines, { c: 7 }, 12)).toEqual([]);
  });
  test("args", () => {
    expect(parseArgs(["t.json", "--tier", "1", "--only", "a,b", "--dry-run"])).toEqual({ path: "t.json", tier: 1, only: ["a", "b"], dryRun: true });
    expect(() => parseArgs(["t.json", "--tier", "5"])).toThrow();
    expect(() => parseArgs([])).toThrow();
  });
});

describe("isTag", () => {
  test("drops audio tags and whisper markers, keeps words", () => {
    expect(["[sighs]", "*Sigh*", "(laughs)", "[pause].", "Meet", "it's"].map(isTag)).toEqual([true, true, true, true, false, false]);
  });
});
