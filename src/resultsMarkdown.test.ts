import { describe, expect, it } from "vitest";

import { resultsToMarkdown } from "./resultsMarkdown";
import { scoreExam } from "./scoring";
import type { AnswerMap, Question } from "./types";

const questions: Question[] = [
  {
    id: 7,
    category: "Developing People and Teams",
    question: "The team | argues.\nWhat should the Scrum Master do?",
    type: "single",
    options: ["Coach them", "Decide for them"],
    correct: [0],
    explanation: "Self-management.",
  },
  {
    id: 12,
    category: "Managing Products with Agility",
    question: "Which two?",
    type: "multiple",
    options: ["A", "B", "C"],
    correct: [0, 2],
    selectCount: 2,
    scoring: "partial",
    explanation: "A and C.",
  },
  {
    id: 30,
    category: "Developing People and Teams",
    question: "Skipped?",
    type: "single",
    options: ["Yes", "No"],
    correct: [1],
    explanation: "No.",
  },
];

const answers: AnswerMap = { 0: [1], 1: [0, 1] };
const markdown = resultsToMarkdown(
  scoreExam(questions, answers),
  new Set([1]),
  new Date("2026-12-11T10:30:00Z"),
);

describe("resultsToMarkdown", () => {
  it("summarizes the score and competencies", () => {
    expect(markdown).toContain("- **Date:** 2026-12-11 10:30 UTC");
    expect(markdown).toContain("not passed");
    expect(markdown).toContain("0 correct, 3 not fully correct, 1 flagged");
    expect(markdown).toContain("| Developing People and Teams | 0.0 / 2 | 0% |");
  });

  it("marks the correct option, the wrong choice and the chosen answer", () => {
    expect(markdown).toContain("### 1. ❌ Wrong");
    expect(markdown).toContain("- ✅ Coach them\n");
    expect(markdown).toContain("- ❌ Decide for them 👉 *your answer*");
    expect(markdown).toContain("> **Explanation:** Self-management.");
  });

  it("shows partial credit, flags, unanswered questions and select counts", () => {
    expect(markdown).toContain("### 2. 🟡 Partially correct (0.50 pt) · 🚩 Flagged");
    expect(markdown).toContain("*Question #12 · Managing Products with Agility · select 2*");
    expect(markdown).toContain("- ✅ A 👉 *your answer*");
    expect(markdown).toMatch(/### 3\. ❌ Wrong[\s\S]*\*Not answered\.\*/);
  });

  it("keeps question text on one line and escapes table pipes", () => {
    expect(markdown).toContain("The team \\| argues. What should the Scrum Master do?");
  });
});
