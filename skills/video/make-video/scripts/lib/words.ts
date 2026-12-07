/**
 * Script-vs-transcript word matching, shared by check.ts and tts.ts.
 */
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
