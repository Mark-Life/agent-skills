import { describe, expect, test } from "bun:test";
import {
  checkDurations,
  checkLoudness,
  checkSfx,
  checkVo,
  denseNeighbours,
  findLine,
  matchOnsets,
  normalizeWords,
  spellNumber,
  onsetsFromLevels,
  parseAstatsLevels,
  parseOnsetsTsv,
  wordOverlap,
} from "../../skills/video/make-video/scripts/check.ts";
import type { Timeline } from "../../skills/video/make-video/scripts/lib/timeline.ts";

const tl: Timeline = {
  fps: 30,
  width: 1920,
  height: 1080,
  duration: 10,
  events: [
    { t: 1, id: "a", sfx: "click" },
    { t: 3, id: "b", sfx: "thump", lead: 0.1 },
    { t: 5, id: "silent" },
  ],
};

describe("checkDurations", () => {
  test("passes within one frame", () => {
    expect(checkDurations(10, 10.02, 10, 30).every((r) => r.status === "pass")).toBe(true);
  });
  test("fails when audio is 2 frames long", () => {
    const rows = checkDurations(10, 10.07, 10, 30);
    expect(rows.filter((r) => r.status === "fail").map((r) => r.check)).toEqual(["duration audio", "duration a/v"]);
  });
  test("fails with no video", () => {
    expect(checkDurations(null, 10, 10, 30)[0].status).toBe("fail");
  });
});

describe("checkLoudness", () => {
  test("passes at -14 / -1.5", () => {
    expect(checkLoudness({ integrated: -14.4, lra: 3, truePeak: -1.5 }).map((r) => r.status)).toEqual(["pass", "pass"]);
  });
  test("fails quiet and hot", () => {
    expect(checkLoudness({ integrated: -16, lra: 3, truePeak: -0.2 }).map((r) => r.status)).toEqual(["fail", "fail"]);
  });
  test("fails on missing values", () => {
    expect(checkLoudness({ integrated: null, lra: null, truePeak: null }).map((r) => r.status)).toEqual(["fail", "fail"]);
  });
});

describe("matchOnsets", () => {
  test("matches nearest within tolerance", () => {
    const m = matchOnsets([1, 3], [1.02, 2.5, 2.95], 0.067);
    expect(m.map((x) => x.onset)).toEqual([1.02, 2.95]);
  });
  test("returns null when out of tolerance", () => {
    expect(matchOnsets([4], [4.3], 0.067)[0].onset).toBeNull();
  });
  test("one onset serves one event", () => {
    expect(matchOnsets([1, 1.02], [1.01], 0.067).map((x) => x.onset)).toEqual([1.01, null]);
  });
});

describe("checkSfx", () => {
  test("uses sfxStart with lead and skips silent events", () => {
    const rows = checkSfx(tl, [1.0, 2.9], 2);
    expect(rows.map((r) => r.status)).toEqual(["pass", "pass"]);
  });
  test("reports the missed event", () => {
    const rows = checkSfx(tl, [1.0, 3.3], 2);
    expect(rows.map((r) => r.status)).toEqual(["pass", "fail"]);
  });
  test("a missed riser or drone warns instead of failing", () => {
    const soft = { ...tl, events: [{ t: 2, id: "r", sfx: "riser" }, { t: 4, id: "d", sfx: "drone_2" }, { t: 6, id: "c", sfx: "click" }] };
    expect(checkSfx(soft, [], 2).map((r) => r.status)).toEqual(["warn", "warn", "fail"]);
  });
  test("a missed event within 150 ms of another sfx warns instead of failing", () => {
    const dense = { ...tl, events: [{ t: 2, id: "key", sfx: "key" }, { t: 2.03, id: "wake", sfx: "thunk" }, { t: 4, id: "lone", sfx: "click" }] };
    const rows = checkSfx(dense, [2.0], 2);
    expect(rows.map((r) => r.status)).toEqual(["pass", "warn", "fail"]);
    expect(rows[1].detail).toContain("30 ms from key");
  });
  test("skips when no sfx events", () => {
    expect(checkSfx({ ...tl, events: [{ t: 1 }] }, [], 2)[0].status).toBe("skip");
  });
});

describe("onset parsing and fallback detector", () => {
  test("reads time_s column", () => {
    expect(parseOnsetsTsv("time_s\tstrength\n1.500\t3\n2.250\t4\n")).toEqual([1.5, 2.25]);
  });
  test("finds the first rising frame", () => {
    const levels = Array.from({ length: 100 }, (_, i) => ({ t: i * 0.01, db: i >= 50 ? -20 : -90 }));
    expect(onsetsFromLevels(levels)).toEqual([0.5]);
  });
  test("ignores a rise below the floor", () => {
    const levels = Array.from({ length: 100 }, (_, i) => ({ t: i * 0.01, db: i >= 50 ? -60 : -100 }));
    expect(onsetsFromLevels(levels)).toEqual([]);
  });
  test("parses astats metadata", () => {
    const log = "frame:0 pts:0 pts_time:0\nlavfi.astats.Overall.RMS_level=-inf\nframe:1 pts:320 pts_time:0.01\nlavfi.astats.Overall.RMS_level=-31.5\n";
    expect(parseAstatsLevels(log)).toEqual([{ t: 0, db: -120 }, { t: 0.01, db: -31.5 }]);
  });
});

describe("word overlap", () => {
  test("normalizes case and punctuation", () => {
    expect(normalizeWords("Meet Tabman, one terminal!")).toEqual(["meet", "tabman", "one", "terminal"]);
  });
  test("digits match spelled numbers", () => {
    expect(normalizeWords("type 1 task, 47 keys")).toEqual(normalizeWords("Type one task. Forty-seven keys."));
    expect(normalizeWords("4,812 photos")).toEqual(["four", "thousand", "eight", "hundred", "twelve", "photos"]);
    expect(spellNumber(2473)).toBe("two thousand four hundred seventy three");
    expect(spellNumber(1e7)).toBe("10000000");
  });
  test("counts repeated words once per hit", () => {
    expect(wordOverlap(["no", "no", "no"], ["no", "no"])).toBeCloseTo(2 / 3);
  });
  test("is 1 for an empty script", () => {
    expect(wordOverlap([], ["x"])).toBe(1);
  });
  test("is 0 for different words", () => {
    expect(wordOverlap(["a", "b"], ["c"])).toBe(0);
  });
});

describe("denseNeighbours", () => {
  test("flags starts within 150 ms, nearest first, inclusive edge", () => {
    expect(denseNeighbours([1, 1.12, 1.25, 3])).toEqual([1, 0, 1, -1]);
    expect(denseNeighbours([23.47, 23.62])).toEqual([1, 0]);
    expect(denseNeighbours([1, 1.2])).toEqual([-1, -1]);
  });
});

/** Whisper words for `text` starting at `t`, 0.3 s apart. */
const said = (text: string, t: number) => text.split(" ").map((w, i) => ({ text: w, start: t + i * 0.3, end: t + i * 0.3 + 0.25 }));

describe("checkVo", () => {
  const voTl: Timeline = {
    ...tl,
    duration: 20,
    voices: { n: { tier: 0 } },
    vo: [
      { id: "a", t: 2, voice: "n", text: "When you type, they all wake up." },
      { id: "b", t: 5, voice: "n", text: "Every window." },
      { id: "c", t: 9, voice: "n", text: "Nobody noticed." },
    ],
  };
  const len = () => 1.5;
  test("passes lines whose words drift up to 2 s from their slot", () => {
    // a lands 1.8 s late, so half of it sits in b's slot; b lands 1 s early.
    const words = [...said("When you type, they all wake up.", 3.8), ...said("Every window.", 6.1), ...said("Nobody noticed.", 9)];
    const rows = checkVo(voTl, words, len);
    expect(rows.map((r) => r.status)).toEqual(["pass", "pass", "pass"]);
    expect(rows[0].detail).toContain("drift +1.80 s");
  });
  test("fails a line that was not said", () => {
    const words = [...said("When you type, they all wake up.", 2), ...said("Nobody noticed.", 9)];
    expect(checkVo(voTl, words, len).map((r) => r.status)).toEqual(["pass", "fail", "pass"]);
  });
  test("fails a line heard far outside its slot", () => {
    const words = [...said("When you type, they all wake up.", 2), ...said("Every window.", 5), ...said("Nobody noticed.", 15)];
    expect(checkVo(voTl, words, len)[2].status).toBe("fail");
  });
});

describe("findLine", () => {
  test("tolerates one filler and split compounds", () => {
    const m = findLine(normalizeWords("Everyone behind it waited."), said("ah every one behind it waited", 1), 0, 5, 1);
    expect(m.score).toBe(1);
  });
  test("prefers the run nearest the slot on a tie", () => {
    const words = [...said("go now", 1), ...said("go now", 4)];
    expect(findLine(["go", "now"], words, 0, 6, 4.2).start).toBe(4);
  });
  test("empty pool scores 0 for a script with words", () => {
    expect(findLine(["go"], [], 0, 5, 1).score).toBe(0);
  });
});
