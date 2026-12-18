import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildGraph,
  loudnormApply,
  panGains,
  parseLoudnorm,
  parseNormType,
  type Plan,
} from "../../skills/video/make-video/scripts/mix.ts";

const plan: Plan = {
  duration: 10,
  sfx: [
    { file: "/s/pop_1.wav", startMs: 500, gainDb: -6, pan: -0.5 },
    { file: "/s/whoosh.wav", startMs: 2880, gainDb: -12, pan: 0 },
  ],
  vo: [{ file: "/v/vo_01.wav", startMs: 1000 }],
  music: [
    { file: "/m/bed.wav", startMs: 200, offset: 4.6, length: 9, gainDb: -14, duck: true, fadeIn: 0.5, fadeOut: 0 },
  ],
  fx: [
    { kind: "muffle", from: 5, to: 5.8, gainDb: -6 },
    { kind: "silence", from: 7.2, to: 7.9, gainDb: 0 },
  ],
};

describe("buildGraph", () => {
  const g = buildGraph(plan);
  test("inputs in order: sfx, vo, music", () => {
    expect(g.inputs).toEqual(["/s/pop_1.wav", "/s/whoosh.wav", "/v/vo_01.wav", "/m/bed.wav"]);
  });
  test("sfx delay, gain, pan", () => {
    expect(g.graph).toContain("[0]aformat=sample_rates=48000:channel_layouts=mono,volume=-6.000dB,pan=stereo|c0=1.000*c0|c1=0.500*c0,adelay=500|500[s0]");
  });
  test("vo delayed at t", () => expect(g.graph).toContain("adelay=1000|1000[v0]"));
  test("music trimmed with offset, fade in, no fade out when 0, delayed", () => {
    expect(g.graph).toContain("atrim=start=4.600:duration=9.000");
    expect(g.graph).toContain("afade=t=in:d=0.500");
    expect(g.graph).not.toContain("afade=t=out");
    expect(g.graph).toContain("adelay=200|200,asetpts=N/SR/TB,apad");
  });
  test("ducking uses sidechaincompress with spec values", () => {
    expect(g.graph).toContain("sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400");
  });
  test("amix normalize=0 and fx enable spans", () => {
    expect(g.graph).toContain("normalize=0");
    expect(g.graph).toContain("lowpass=f=6000:enable='between(t,5.000,5.800)'");
    expect(g.graph).toContain("volume=0:enable='between(t,7.200,7.900)'");
    expect(g.graph).toContain("atrim=0:10.000");
  });
  test("fadeOut places the fade at the end of the cue", () => {
    const f = buildGraph({ ...plan, music: [{ ...plan.music[0], fadeOut: 2 }] });
    expect(f.graph).toContain("afade=t=out:st=7.000:d=2.000");
  });
  test("no duck: no sidechain; no vo/music: still valid", () => {
    expect(buildGraph({ ...plan, music: [{ ...plan.music[0], duck: false }] }).graph).not.toContain("sidechaincompress");
    const empty = buildGraph({ duration: 3, sfx: [], vo: [], music: [], fx: [] });
    expect(empty.inputs).toEqual([]);
    expect(empty.graph).toContain("[final]");
  });
  test("stem buses keep only their inputs", () => {
    expect(buildGraph(plan, "sfx").inputs).toHaveLength(2);
    expect(buildGraph(plan, "vo").inputs).toEqual(["/v/vo_01.wav"]);
    expect(buildGraph(plan, "music").inputs).toEqual(["/v/vo_01.wav", "/m/bed.wav"]);
  });
});

describe("helpers", () => {
  test("panGains never boosts", () => {
    expect(panGains(0)).toEqual({ l: 1, r: 1 });
    expect(panGains(0.6)).toEqual({ l: 0.4, r: 1 });
    expect(panGains(-1)).toEqual({ l: 1, r: 0 });
  });
  test("loudnorm parse + apply", () => {
    const err = `noise\n{\n "input_i" : "-19.69",\n "input_tp" : "-5.71",\n "input_lra" : "3.20",\n "input_thresh" : "-30.1",\n "target_offset" : "0.04"\n}\n`;
    const m = parseLoudnorm(err);
    expect(loudnormApply(m)).toContain("measured_I=-19.69:measured_TP=-5.71:measured_LRA=3.20:measured_thresh=-30.1:offset=0.04:linear=true");
    expect(() => parseLoudnorm("none")).toThrow();
    expect(() => parseLoudnorm('{"input_i":"-inf"}')).toThrow(/silent/);
  });
  test("parseNormType", () => {
    const log = "Output True Peak:     -1.5 dBTP\nOutput LRA:            6.0 LU\n\nNormalization Type:   Dynamic\nTarget Offset:        +0.1 LU\n";
    expect(parseNormType(log)).toBe("Dynamic");
    expect(parseNormType(log.replace("Dynamic", "Linear"))).toBe("Linear");
    expect(parseNormType("no summary")).toBeNull();
  });
});

const hasFfmpeg = Boolean(Bun.which("ffmpeg"));

/** Render one bus of `p` with real ffmpeg and return [start, end] of each silent span. */
const silences = (p: Plan, bus: "full" | "music", dir: string) => {
  const g = buildGraph(p, bus);
  const out = join(dir, `${bus}.wav`);
  const r = Bun.spawnSync(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", ...g.inputs.flatMap((f) => ["-i", f]), "-filter_complex", g.graph, "-map", `[${g.out}]`, out]);
  if (r.exitCode !== 0) throw new Error(r.stderr.toString());
  const log = Bun.spawnSync(["ffmpeg", "-hide_banner", "-i", out, "-af", "silencedetect=n=-60dB:d=0.2", "-f", "null", "-"]).stderr.toString();
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((s, i) => [s, ends[i]]);
};

describe.skipIf(!hasFfmpeg)("music cue with offset > 0 (real ffmpeg)", () => {
  const dir = mkdtempSync(join(tmpdir(), "mix-offset-"));
  const tone = join(dir, "tone.wav");
  const vo = join(dir, "vo.wav");
  Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "sine=f=440:d=10:sample_rate=48000", "-ac", "2", tone]);
  Bun.spawnSync(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "sine=f=220:d=0.5:sample_rate=48000", vo]);
  // offset 2 s into the file, placed at in=3 s for 2 s: silence 0-3, tone 3-5, silence 5-6.
  const cue = { file: tone, startMs: 3000, offset: 2, length: 2, gainDb: -14, duck: false, fadeIn: 0, fadeOut: 0 };
  const p: Plan = { duration: 6, sfx: [], vo: [], music: [cue], fx: [] };
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  for (const bus of ["music", "full"] as const)
    test(`${bus} bus: music starts at in, not at 0`, () => {
      const s = silences(p, bus, dir);
      expect(s[0][0]).toBeCloseTo(0, 1);
      expect(s[0][1]).toBeCloseTo(3, 1);
      expect(s[1][0]).toBeCloseTo(5, 1);
    });
  test("ducked cue keeps its delay", () => {
    const ducked: Plan = { ...p, vo: [{ file: vo, startMs: 5500 }], music: [{ ...cue, duck: true }] };
    const s = silences(ducked, "music", dir);
    expect(s[0][1]).toBeCloseTo(3, 1);
  });
});
