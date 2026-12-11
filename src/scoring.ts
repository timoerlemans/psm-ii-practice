import { QUESTION_CATEGORIES, type AnswerMap, type Question, type QuestionCategory } from "./types";

/** Minimum share of the maximum Score needed to pass, in percent. */
export const PASS_PERCENTAGE = 85;

/** Absorbs floating-point drift when summing Partial credit fractions. */
const EPSILON = 1e-9;

export type QuestionOutcome = "correct" | "partial" | "wrong";

export interface ScoredQuestion {
  question: Question;
  /** Selected option indices, sorted and de-duplicated; empty when there is no Answer. */
  answer: number[];
  outcome: QuestionOutcome;
  /** Points earned, between 0 and 1. */
  score: number;
}

export interface CompetencyScore {
  competency: QuestionCategory;
  score: number;
  maxScore: number;
  /** Whole percent, for display. */
  percentage: number;
}

export interface ExamResult {
  /** In attempt order, so index i matches Answer i and Flag i. */
  questions: ScoredQuestion[];
  score: number;
  maxScore: number;
  /** One decimal, rounded down so a failing Score never displays as the Pass threshold. */
  percentage: number;
  passed: boolean;
  /** Official Competency order; only Competencies present in the attempt. */
  byCompetency: CompetencyScore[];
}

function normalizeAnswer(answer: readonly number[]): number[] {
  return [...new Set(answer)].sort((left, right) => left - right);
}

function scoreQuestion(question: Question, answer: number[]): number {
  const correct = normalizeAnswer(question.correct);

  if (question.type === "multiple" && question.scoring === "partial") {
    const correctSet = new Set(correct);
    const chosenCorrect = answer.filter((optionIndex) => correctSet.has(optionIndex)).length;
    return chosenCorrect / correct.length;
  }

  return correct.join(",") === answer.join(",") ? 1 : 0;
}

function toOutcome(score: number): QuestionOutcome {
  if (score >= 1 - EPSILON) return "correct";
  if (score > EPSILON) return "partial";
  return "wrong";
}

function meetsPassThreshold(score: number, maxScore: number): boolean {
  return maxScore > 0 && score * 100 >= PASS_PERCENTAGE * maxScore - EPSILON;
}

function toDisplayPercentage(score: number, maxScore: number, decimals: number): number {
  if (maxScore === 0) return 0;
  const factor = 10 ** decimals;
  return Math.floor((score / maxScore) * 100 * factor + EPSILON) / factor;
}

/** Scores an Exam attempt. Each Question is worth one point; Flags play no part. */
export function scoreExam(questions: readonly Question[], answers: AnswerMap): ExamResult {
  const scored = questions.map((question, index): ScoredQuestion => {
    const answer = normalizeAnswer(answers[index] ?? []);
    const score = scoreQuestion(question, answer);
    return { question, answer, outcome: toOutcome(score), score };
  });

  const score = scored.reduce((total, entry) => total + entry.score, 0);
  const maxScore = scored.length;

  const byCompetency = QUESTION_CATEGORIES.flatMap((competency): CompetencyScore[] => {
    const entries = scored.filter((entry) => entry.question.category === competency);
    if (entries.length === 0) return [];
    const competencyScore = entries.reduce((total, entry) => total + entry.score, 0);
    return [
      {
        competency,
        score: competencyScore,
        maxScore: entries.length,
        percentage: toDisplayPercentage(competencyScore, entries.length, 0),
      },
    ];
  });

  return {
    questions: scored,
    score,
    maxScore,
    percentage: toDisplayPercentage(score, maxScore, 1),
    passed: meetsPassThreshold(score, maxScore),
    byCompetency,
  };
}
