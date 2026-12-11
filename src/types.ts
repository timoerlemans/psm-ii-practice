export const QUESTION_CATEGORIES = [
  "Understanding and Applying the Scrum Framework",
  "Developing People and Teams",
  "Managing Products with Agility",
  "Developing and Delivering Products Professionally",
  "Evolving the Agile Organization",
] as const;

export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];
export type QuestionType = "single" | "multiple";
export type QuestionScoring = "exact" | "partial";
export type Phase = "loading" | "start" | "exam" | "review" | "error";
export type AnswerMap = Record<number, number[]>;

export interface Question {
  id: number;
  category: QuestionCategory;
  question: string;
  type: QuestionType;
  options: string[];
  correct: number[];
  explanation: string;
  selectCount?: number;
  tags?: string[];
  scoring?: QuestionScoring;
}

export interface SavedExamState {
  phase: Phase;
  questions: Question[];
  currentQ: number;
  answers: AnswerMap;
  timeLeft: number;
  flagged: number[];
}
