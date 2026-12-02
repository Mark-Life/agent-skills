import { describe, expect, test } from "bun:test";
import {
  buildArgs,
  gainToPeak,
  jitterFor,
  NAMES,
  parseArgs,
  parseMaxVolume,
  RECIPES,
} from "../../skills/video/make-video/scripts/sfx.ts";

describe("sfx recipes", () => {
  test("every recipe maps to [out] and has inputs", () => {
    for (const n of NAMES) {
      const r = RECIPES[n]();
      expect(r.inputs.length).toBeGreaterThan(0);
      expect(r.graph).toContain("[out]");
    }
    expect(NAMES).toEqual([
      "click", "pop", "blip", "whoosh", "whoosh_sweep", "thump", "riser",
      "glitch", "typing", "ding", "chime", "drone", "stamp",
    ]);
  });

  test("buildArgs: lavfi inputs, pitch adds asetrate", () => {
    const a = buildArgs("riser", 1, "o.wav");
    expect(a.filter((x) => x === "-f").length).toBe(2);
    expect(a.at(-1)).toBe("o.wav");
    const p = buildArgs("click", 1.05, "o.wav");
    expect(p[p.indexOf("-filter_complex") + 1]).toContain("asetrate=50400.00");
    expect(p[p.indexOf("-map") + 1]).toBe("[outp]");
  });

  test("typing has five delayed keys", () => {
    const g = RECIPES.typing().graph;
    expect(g.match(/adelay=/g)?.length).toBe(5);
    expect(g).toContain("adelay=360|360");
  });
});

describe("jitter", () => {
  test("same seed same result, within bounds", () => {
    expect(jitterFor(1, "pop", 2)).toEqual(jitterFor(1, "pop", 2));
    expect(jitterFor(1, "pop", 2)).not.toEqual(jitterFor(2, "pop", 2));
    for (let i = 1; i <= 50; i++) {
      const j = jitterFor(i, "click", i);
      expect(Math.abs(j.pitch - 1)).toBeLessThanOrEqual(0.08);
      expect(Math.abs(j.gainDb)).toBeLessThanOrEqual(2);
    }
    expect(jitterFor(5, "pop", 0)).toEqual({ pitch: 1, gainDb: 0 });
  });
});

describe("helpers", () => {
  test("gain and volumedetect parse", () => {
    expect(gainToPeak(-10.5, -3)).toBeCloseTo(7.5);
    expect(parseMaxVolume("x max_volume: -9.1 dB\n")).toBe(-9.1);
    expect(parseMaxVolume("nothing")).toBeNull();
  });
  test("parseArgs", () => {
    expect(parseArgs(["--out", "s/", "--only", "click,pop", "--variants", "2", "--seed", "7"])).toEqual({
      out: "s/", only: ["click", "pop"], variants: 2, seed: 7,
    });
    expect(() => parseArgs(["--only", "nope"])).toThrow(/unknown sound/);
    expect(parseArgs([]).variants).toBe(3);
  });
});
