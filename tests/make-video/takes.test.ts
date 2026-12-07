import { describe, expect, test } from "bun:test";
import { innerGap, judgeTake, mlxArgs, pickTake, QWEN3_MODEL } from "../../skills/video/make-video/scripts/lib/takes.ts";
import { validate, type Timeline } from "../../skills/video/make-video/scripts/lib/timeline.ts";
import { parseArgs } from "../../skills/video/make-video/scripts/tts.ts";

const flag = (args: string[], name: string) => args[args.indexOf(name) + 1];

describe("mlxArgs", () => {
  test("kokoro is the default engine", () => {
    const a = mlxArgs("Hi.", { tier: 1, voiceId: "bm_george" }, "/tmp/o", "k", {});
    expect(flag(a, "--model")).toBe("mlx-community/Kokoro-82M-bf16");
    expect(flag(a, "--lang_code")).toBe("b");
    expect(a).not.toContain("--instruct");
  });
  test("qwen3 passes speaker, instruct and model", () => {
    const a = mlxArgs("Hi.", { tier: 1, engine: "qwen3", voiceId: "ryan", instruct: "calm, close mic" }, "/tmp/o", "t1", {});
    expect(flag(a, "--model")).toBe(QWEN3_MODEL);
    expect(flag(a, "--voice")).toBe("ryan");
    expect(flag(a, "--instruct")).toBe("calm, close mic");
    expect(flag(a, "--file_prefix")).toBe("t1");
  });
  test("voice.model beats env, env beats default", () => {
    const v = { tier: 1 as const, engine: "qwen3" as const };
    expect(flag(mlxArgs("x", v, "o", "p", { QWEN3_MODEL: "env/m" }), "--model")).toBe("env/m");
    expect(flag(mlxArgs("x", { ...v, model: "own/m" }, "o", "p", { QWEN3_MODEL: "env/m" }), "--model")).toBe("own/m");
  });
});

describe("take selection", () => {
  const take = (k: number, heard: string, seconds = 2, gap = 0) => ({ k, heard, seconds, gap });
  const script = "Everyone behind it waited, 47 seconds.";
  test("clean when it says exactly the script", () => {
    expect(judgeTake(script, take(1, "Every one behind it waited, forty-seven seconds."))).toBeNull();
  });
  test("rejects fillers, dropped words and long pauses", () => {
    expect(judgeTake(script, take(1, "Ah, everyone behind it waited, 47 seconds."))).toContain("heard");
    expect(judgeTake(script, take(2, "Everyone behind it waited."))).toContain("heard");
    expect(judgeTake(script, take(3, script, 3, 1.4))).toContain("pause");
  });
  test("picks the clean take nearest the median length", () => {
    // a 23 s runaway and a rushed read lose to the middle take
    expect(pickTake([take(1, "", 23), take(2, "", 2.4), take(3, "", 1.1)])?.k).toBe(2);
    expect(pickTake([take(1, "", 2), take(2, "", 3)])?.k).toBe(1);
    expect(pickTake([])).toBeNull();
  });
  test("innerGap ignores silence at the ends", () => {
    const spans = [{ from: 0, to: 0.02 }, { from: 1.1, to: 1.5 }, { from: 2.2, to: 2.6 }, { from: 2.92, to: 3 }];
    expect(innerGap(spans, 3)).toBeCloseTo(0.4);
    expect(innerGap([], 3)).toBe(0);
  });
});

describe("tts args and voice schema", () => {
  test("--takes", () => {
    expect(parseArgs(["t.json", "--takes", "3"]).takes).toBe(3);
    expect(parseArgs(["t.json"]).takes).toBeUndefined();
    expect(() => parseArgs(["t.json", "--takes", "0"])).toThrow();
    expect(() => parseArgs(["t.json", "--takes", "x"])).toThrow();
  });
  test("engine must be kokoro or qwen3", () => {
    const tl = (engine: string): Timeline => ({
      fps: 30, width: 1920, height: 1080, duration: 5, events: [],
      vo: [{ id: "a", t: 0, voice: "n", text: "Hi." }],
      voices: { n: { tier: 1, engine: engine as "qwen3" } },
    });
    expect(validate(tl("qwen3"))).toEqual([]);
    expect(validate(tl("qwen3-tts"))[0]).toContain("voices.n.engine");
  });
});
