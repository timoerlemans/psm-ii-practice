import { describe, expect, it } from "vitest";

import { shuffleOptions } from "./shuffle";
import type { Question } from "./types";

const base: Question = {
  id: 1,
  category: "Developing People and Teams",
  question: "Q?",
  type: "multiple",
  options: ["A", "B", "C", "D", "E"],
  correct: [1, 3],
  selectCount: 2,
  explanation: "",
};

/** Deterministic pseudo-random generator so tests are reproducible. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe("shuffleOptions", () => {
  it("keeps the correct answers pointing at the same option texts", () => {
    for (let seed = 1; seed < 50; seed++) {
      const shuffled = shuffleOptions(base, seeded(seed));
      expect(shuffled.correct.map((i) => shuffled.options[i]).sort()).toEqual(["B", "D"]);
      expect([...shuffled.options].sort()).toEqual(base.options);
    }
  });

  it("actually changes the option order for some seeds", () => {
    const orders = new Set<string>();
    for (let seed = 1; seed < 50; seed++)
      orders.add(shuffleOptions(base, seeded(seed)).options.join());
    expect(orders.size).toBeGreaterThan(1);
  });

  it("returns correct indices sorted ascending", () => {
    for (let seed = 1; seed < 20; seed++) {
      const { correct } = shuffleOptions(base, seeded(seed));
      expect(correct).toEqual([...correct].sort((a, b) => a - b));
    }
  });

  it("does not mutate the original question", () => {
    shuffleOptions(base, seeded(7));
    expect(base.options).toEqual(["A", "B", "C", "D", "E"]);
    expect(base.correct).toEqual([1, 3]);
  });

  it("leaves True/False questions in their fixed order", () => {
    const tf: Question = { ...base, type: "single", options: ["True", "False"], correct: [1] };
    for (let seed = 1; seed < 20; seed++) {
      expect(shuffleOptions(tf, seeded(seed))).toEqual(tf);
    }
  });
});
