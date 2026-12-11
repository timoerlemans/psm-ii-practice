import { describe, expect, it } from "vitest";

import { PASS_PERCENTAGE, scoreExam } from "./scoring";
import type { AnswerMap, Question, QuestionCategory } from "./types";

let nextId = 1;

function single(
  correct: number,
  category: QuestionCategory = "Developing People and Teams",
): Question {
  return {
    id: nextId++,
    category,
    question: "Scenario?",
    type: "single",
    options: ["A", "B", "C", "D"],
    correct: [correct],
    explanation: "Because.",
  };
}

function multiple(correct: number[], scoring: "exact" | "partial" = "exact"): Question {
  return {
    id: nextId++,
    category: "Managing Products with Agility",
    question: "Scenario?",
    type: "multiple",
    options: ["A", "B", "C", "D", "E"],
    correct,
    selectCount: correct.length,
    explanation: "Because.",
    scoring,
  };
}

/** Builds an attempt of `count` single-answer Questions where the first `right` are answered correctly. */
function attempt(count: number, right: number): { questions: Question[]; answers: AnswerMap } {
  const questions = Array.from({ length: count }, () => single(0));
  const answers: AnswerMap = {};
  questions.forEach((_, index) => {
    answers[index] = index < right ? [0] : [1];
  });
  return { questions, answers };
}

describe("scoreExam", () => {
  it("scores a fully correct attempt as passed", () => {
    const { questions, answers } = attempt(30, 30);
    const result = scoreExam(questions, answers);

    expect(result.score).toBe(30);
    expect(result.maxScore).toBe(30);
    expect(result.percentage).toBe(100);
    expect(result.passed).toBe(true);
  });

  it("treats a missing Answer as wrong", () => {
    const questions = [single(0), single(2)];
    const result = scoreExam(questions, { 0: [0] });

    expect(result.questions.map((q) => q.outcome)).toEqual(["correct", "wrong"]);
    expect(result.questions[1].answer).toEqual([]);
    expect(result.score).toBe(1);
  });

  it("ignores Answer order and duplicates for exact multiple-answer Questions", () => {
    const result = scoreExam([multiple([1, 3])], { 0: [3, 1, 3] });

    expect(result.questions[0].outcome).toBe("correct");
    expect(result.score).toBe(1);
  });

  it("gives no points for a partly right exact multiple-answer Question", () => {
    const result = scoreExam([multiple([0, 1, 2])], { 0: [0, 1, 4] });

    expect(result.questions[0].outcome).toBe("wrong");
    expect(result.score).toBe(0);
  });

  it("gives Partial credit per correct option and reports the Outcome as partial", () => {
    const result = scoreExam([multiple([0, 1, 2], "partial")], { 0: [0, 1, 4] });

    expect(result.questions[0].outcome).toBe("partial");
    expect(result.questions[0].score).toBeCloseTo(2 / 3);
  });

  it("reports a fully right partial-credit Question as correct", () => {
    const result = scoreExam([multiple([0, 1, 2], "partial")], { 0: [2, 0, 1] });

    expect(result.questions[0].outcome).toBe("correct");
    expect(result.questions[0].score).toBe(1);
  });

  describe("Pass threshold", () => {
    it(`passes at exactly ${PASS_PERCENTAGE}%`, () => {
      const { questions, answers } = attempt(20, 17);
      const result = scoreExam(questions, answers);

      expect(result.percentage).toBe(85);
      expect(result.passed).toBe(true);
    });

    it("does not pass just below the threshold, even when the displayed value would round up", () => {
      // 84.95% to 84.99%: 1699 of 2000 points would be 84.95%.
      const { questions, answers } = attempt(2000, 1699);
      const result = scoreExam(questions, answers);

      expect(result.passed).toBe(false);
      expect(result.percentage).toBeLessThan(PASS_PERCENTAGE);
    });

    it("passes at exactly the threshold when the Score is built from Partial credit fractions", () => {
      // 25 correct singles + two partial Questions at 1/4 each = 25.5 of 30 = 85%.
      const singles = Array.from({ length: 28 }, () => single(0));
      const partials = [multiple([0, 1, 2, 3], "partial"), multiple([0, 1, 2, 3], "partial")];
      const questions = [...singles, ...partials];
      const answers: AnswerMap = {};
      singles.forEach((_, index) => (answers[index] = index < 25 ? [0] : [1]));
      answers[28] = [0];
      answers[29] = [1];

      const result = scoreExam(questions, answers);
      expect(result.score).toBeCloseTo(25.5);
      expect(result.passed).toBe(true);
    });
  });

  it("does not divide by zero for an empty attempt", () => {
    const result = scoreExam([], {});

    expect(result.percentage).toBe(0);
    expect(result.passed).toBe(false);
    expect(result.byCompetency).toEqual([]);
  });

  it("breaks the Score down per Competency in official order, listing only Competencies present", () => {
    const questions = [
      single(0, "Evolving the Agile Organization"),
      single(0, "Understanding and Applying the Scrum Framework"),
      single(0, "Evolving the Agile Organization"),
    ];
    const result = scoreExam(questions, { 0: [0], 1: [1], 2: [1] });

    expect(result.byCompetency).toEqual([
      {
        competency: "Understanding and Applying the Scrum Framework",
        score: 0,
        maxScore: 1,
        percentage: 0,
      },
      { competency: "Evolving the Agile Organization", score: 1, maxScore: 2, percentage: 50 },
    ]);
  });
});
