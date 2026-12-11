import type { Question } from "./types";

export function shuffleArray<T>(arr: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function isTrueFalse(question: Question): boolean {
  return (
    question.options.length === 2 &&
    question.options[0] === "True" &&
    question.options[1] === "False"
  );
}

/**
 * Returns a copy of the question with its options in random order and `correct`
 * remapped to the new positions, so option position never gives the answer away.
 * True/False questions keep their conventional order.
 */
export function shuffleOptions(question: Question, random: () => number = Math.random): Question {
  if (isTrueFalse(question)) return question;

  const order = shuffleArray(
    question.options.map((_, idx) => idx),
    random,
  );
  const correctSet = new Set(question.correct);

  return {
    ...question,
    options: order.map((oldIdx) => question.options[oldIdx]),
    correct: order
      .map((oldIdx, newIdx) => (correctSet.has(oldIdx) ? newIdx : -1))
      .filter((idx) => idx >= 0),
  };
}
