import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  QUESTION_CATEGORIES,
  type QuestionCategory,
  type QuestionScoring,
  type QuestionType,
} from "../src/types";

type UnknownRecord = Record<string, unknown>;

interface ValidationResult {
  errors: string[];
  warnings: string[];
  categoryCounts: Map<QuestionCategory, number>;
  typeCounts: Map<QuestionType, number>;
  scoringCounts: Map<QuestionScoring, number>;
  tagCounts: Map<string, number>;
}

const QUESTIONS_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "public",
  "questions.json",
);
const ALLOWED_TYPES = new Set<QuestionType>(["single", "multiple"]);
const ALLOWED_SCORING = new Set<QuestionScoring>(["exact", "partial"]);
const ALLOWED_CATEGORY_SET = new Set<string>(QUESTION_CATEGORIES);
const EXAM_SIZE = 30;
const MAX_LONGEST_CORRECT_RATIO = 0.35;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function readQuestions(): unknown {
  let fileText: string;
  try {
    fileText = readFileSync(QUESTIONS_PATH, "utf8");
  } catch (error) {
    throw new Error(`Failed to read questions.json: ${getErrorMessage(error)}`);
  }

  try {
    return JSON.parse(fileText) as unknown;
  } catch (error) {
    throw new Error(`Failed to parse questions.json: ${getErrorMessage(error)}`);
  }
}

function isPlainObject(value: unknown): value is UnknownRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isQuestionCategory(value: unknown): value is QuestionCategory {
  return typeof value === "string" && ALLOWED_CATEGORY_SET.has(value);
}

function isQuestionType(value: unknown): value is QuestionType {
  return typeof value === "string" && ALLOWED_TYPES.has(value as QuestionType);
}

function isQuestionScoring(value: unknown): value is QuestionScoring {
  return typeof value === "string" && ALLOWED_SCORING.has(value as QuestionScoring);
}

function addCount<T>(counts: Map<T, number>, key: T): void {
  counts.set(key, (counts.get(key) || 0) + 1);
}

function getNormalizedOptions(questionItem: UnknownRecord): string[] {
  if (!Array.isArray(questionItem.options)) return [];
  return questionItem.options
    .filter((optionValue): optionValue is string => typeof optionValue === "string")
    .map((optionValue) => optionValue.trim().toLowerCase());
}

function hasTrueFalseShape(questionItem: UnknownRecord): boolean {
  const normalizedOptions = getNormalizedOptions(questionItem);
  return normalizedOptions.some((optionValue) => optionValue === "true" || optionValue === "false");
}

function isStrictTrueFalseQuestion(questionItem: UnknownRecord): boolean {
  const normalizedOptions = getNormalizedOptions(questionItem).sort();
  return (
    normalizedOptions.length === 2 &&
    normalizedOptions[0] === "false" &&
    normalizedOptions[1] === "true"
  );
}

function describeQuestion(questionItem: UnknownRecord, questionIndex: number): string {
  return Number.isInteger(questionItem.id)
    ? `question ${questionItem.id}`
    : `question at index ${questionIndex}`;
}

function validateQuestions(questions: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<number>();
  const validIds: number[] = [];
  const categoryCounts = new Map<QuestionCategory, number>();
  const typeCounts = new Map<QuestionType, number>();
  const scoringCounts = new Map<QuestionScoring, number>();
  const tagCounts = new Map<string, number>();

  if (!Array.isArray(questions)) {
    return {
      errors: ["questions.json must contain a top-level array."],
      warnings,
      categoryCounts,
      typeCounts,
      scoringCounts,
      tagCounts,
    };
  }

  if (questions.length === 0) {
    errors.push("questions.json must contain at least one question.");
  }

  if (questions.length > 0 && questions.length < EXAM_SIZE) {
    errors.push(
      `questions.json must contain at least ${EXAM_SIZE} questions for a full PSM II attempt.`,
    );
  }

  questions.forEach((questionItem, questionIndex) => {
    if (!isPlainObject(questionItem)) {
      errors.push(`question at index ${questionIndex}: must be an object.`);
      return;
    }

    const questionLabel = describeQuestion(questionItem, questionIndex);

    if (
      typeof questionItem.id !== "number" ||
      !Number.isInteger(questionItem.id) ||
      questionItem.id <= 0
    ) {
      errors.push(`${questionLabel}: id must be a positive integer.`);
    } else if (seenIds.has(questionItem.id)) {
      errors.push(`${questionLabel}: id must be unique.`);
    } else {
      seenIds.add(questionItem.id);
      validIds.push(questionItem.id);
    }

    if (!isNonEmptyString(questionItem.category)) {
      errors.push(`${questionLabel}: category must be a non-empty string.`);
    } else if (!isQuestionCategory(questionItem.category)) {
      errors.push(
        `${questionLabel}: category "${questionItem.category}" is not one of: ${QUESTION_CATEGORIES.join(", ")}.`,
      );
    } else {
      addCount(categoryCounts, questionItem.category);
    }

    if (!isNonEmptyString(questionItem.question)) {
      errors.push(`${questionLabel}: question must be a non-empty string.`);
    }

    if (!isNonEmptyString(questionItem.explanation)) {
      errors.push(`${questionLabel}: explanation must be a non-empty string.`);
    }

    if (!isQuestionType(questionItem.type)) {
      errors.push(`${questionLabel}: type must be either "single" or "multiple".`);
    } else {
      addCount(typeCounts, questionItem.type);
    }

    const scoring = questionItem.scoring === undefined ? "exact" : questionItem.scoring;
    if (!isQuestionScoring(scoring)) {
      errors.push(`${questionLabel}: scoring must be either "exact" or "partial" when defined.`);
    } else {
      addCount(scoringCounts, scoring);
      if (scoring === "partial" && questionItem.type !== "multiple") {
        errors.push(`${questionLabel}: partial scoring is only supported for multiple questions.`);
      }
    }

    if (questionItem.tags !== undefined) {
      if (!Array.isArray(questionItem.tags)) {
        errors.push(`${questionLabel}: tags must be an array of non-empty strings when defined.`);
      } else {
        const normalizedTags = new Set<string>();
        questionItem.tags.forEach((tagValue, tagIndex) => {
          if (!isNonEmptyString(tagValue)) {
            errors.push(`${questionLabel}: tag ${tagIndex} must be a non-empty string.`);
            return;
          }

          const normalizedTag = tagValue.trim().toLowerCase();
          if (normalizedTags.has(normalizedTag)) {
            errors.push(`${questionLabel}: tag ${tagIndex} duplicates another tag.`);
          }
          normalizedTags.add(normalizedTag);
          addCount(tagCounts, tagValue.trim());
        });
      }
    }

    if (!Array.isArray(questionItem.options) || questionItem.options.length < 2) {
      errors.push(`${questionLabel}: options must contain at least two entries.`);
    } else {
      const normalizedOptions = new Set<string>();
      questionItem.options.forEach((optionValue, optionIndex) => {
        if (!isNonEmptyString(optionValue)) {
          errors.push(`${questionLabel}: option ${optionIndex} must be a non-empty string.`);
          return;
        }

        const normalizedOption = optionValue.trim().toLowerCase();
        if (normalizedOptions.has(normalizedOption)) {
          errors.push(`${questionLabel}: option ${optionIndex} duplicates another option.`);
        }
        normalizedOptions.add(normalizedOption);
      });

      if (hasTrueFalseShape(questionItem) && !isStrictTrueFalseQuestion(questionItem)) {
        errors.push(
          `${questionLabel}: true/false questions must have exactly "True" and "False" options.`,
        );
      }
    }

    if (!Array.isArray(questionItem.correct) || questionItem.correct.length === 0) {
      errors.push(`${questionLabel}: correct must contain at least one answer index.`);
    } else {
      const correctIndices = new Set<number>();
      questionItem.correct.forEach((answerIndex, correctIndex) => {
        if (typeof answerIndex !== "number" || !Number.isInteger(answerIndex)) {
          errors.push(`${questionLabel}: correct[${correctIndex}] must be an integer.`);
          return;
        }

        if (
          Array.isArray(questionItem.options) &&
          (answerIndex < 0 || answerIndex >= questionItem.options.length)
        ) {
          errors.push(
            `${questionLabel}: correct[${correctIndex}] points outside the options array.`,
          );
        }

        if (correctIndices.has(answerIndex)) {
          errors.push(
            `${questionLabel}: correct[${correctIndex}] duplicates another correct index.`,
          );
        }
        correctIndices.add(answerIndex);
      });
    }

    if (questionItem.type === "single") {
      if (Array.isArray(questionItem.correct) && questionItem.correct.length !== 1) {
        errors.push(`${questionLabel}: single questions must have exactly one correct answer.`);
      }
      if (questionItem.selectCount !== undefined) {
        errors.push(`${questionLabel}: single questions must not define selectCount.`);
      }
    }

    if (questionItem.type === "multiple") {
      if (
        typeof questionItem.selectCount !== "number" ||
        !Number.isInteger(questionItem.selectCount) ||
        questionItem.selectCount < 2
      ) {
        errors.push(
          `${questionLabel}: multiple questions must define selectCount as an integer of at least 2.`,
        );
      } else if (
        Array.isArray(questionItem.options) &&
        questionItem.selectCount > questionItem.options.length
      ) {
        errors.push(`${questionLabel}: selectCount cannot exceed the number of options.`);
      }

      if (
        Array.isArray(questionItem.correct) &&
        questionItem.correct.length !== questionItem.selectCount
      ) {
        errors.push(`${questionLabel}: correct answer count must match selectCount.`);
      }
    }
  });

  if (validIds.length === questions.length) {
    const sortedIds = [...validIds].sort((leftId, rightId) => leftId - rightId);
    const hasConsecutiveIds = sortedIds.every(
      (questionId, questionIndex) => questionId === questionIndex + 1,
    );
    if (!hasConsecutiveIds) {
      warnings.push("Question ids are unique but not consecutive from 1.");
    }
  }

  QUESTION_CATEGORIES.forEach((categoryName) => {
    if (!categoryCounts.has(categoryName)) {
      warnings.push(`No questions found for competency: ${categoryName}.`);
    }
  });

  if (!typeCounts.has("multiple")) {
    warnings.push("No multiple-answer questions found; PSM II includes multiple-answer questions.");
  }

  if (!scoringCounts.has("partial")) {
    warnings.push(
      "No partial-credit questions found; Scrum.org provides partial credit on some PSM II questions.",
    );
  }

  const trueFalseCount = questions.filter(
    (questionItem): questionItem is UnknownRecord =>
      isPlainObject(questionItem) && isStrictTrueFalseQuestion(questionItem),
  ).length;
  if (trueFalseCount === 0) {
    warnings.push("No true/false questions found; PSM II can include true/false questions.");
  }

  // Length bias: if the correct answer is usually the longest option, test-takers can
  // guess without understanding. Keep it near chance level (1 in 4 for four options).
  const lengthAuditable = questions.filter(
    (questionItem): questionItem is UnknownRecord =>
      isPlainObject(questionItem) &&
      questionItem.type === "single" &&
      Array.isArray(questionItem.options) &&
      questionItem.options.length > 2 &&
      Array.isArray(questionItem.correct) &&
      questionItem.correct.length === 1,
  );
  const longestCorrectCount = lengthAuditable.filter((questionItem) => {
    const lengths = getNormalizedOptions(questionItem).map((option) => option.length);
    const [correctIndex] = questionItem.correct as unknown[];
    const correctLength = typeof correctIndex === "number" ? (lengths[correctIndex] ?? 0) : 0;
    return lengths.filter((length) => length >= correctLength).length === 1;
  }).length;
  if (
    lengthAuditable.length > 0 &&
    longestCorrectCount / lengthAuditable.length > MAX_LONGEST_CORRECT_RATIO
  ) {
    warnings.push(
      `Correct answer is the uniquely longest option in ${longestCorrectCount} of ${lengthAuditable.length} single-answer questions; balance option lengths so length does not give the answer away.`,
    );
  }

  return { errors, warnings, categoryCounts, typeCounts, scoringCounts, tagCounts };
}

function formatOrderedCategoryCounts(categoryCounts: Map<QuestionCategory, number>): string {
  return QUESTION_CATEGORIES.map(
    (categoryName) => `${categoryName}: ${categoryCounts.get(categoryName) || 0}`,
  ).join("; ");
}

function formatCounts<T extends string>(counts: Map<T, number>): string {
  return Array.from(counts.entries())
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .map(([key, value]) => `${key}: ${value}`)
    .join("; ");
}

function formatTopTags(tagCounts: Map<string, number>): string {
  const topTags = Array.from(tagCounts.entries())
    .sort(([, leftCount], [, rightCount]) => rightCount - leftCount)
    .slice(0, 12);

  return topTags.length > 0
    ? topTags.map(([tagName, count]) => `${tagName}: ${count}`).join("; ")
    : "none";
}

function main(): void {
  const questions = readQuestions();
  const { errors, warnings, categoryCounts, typeCounts, scoringCounts, tagCounts } =
    validateQuestions(questions);

  warnings.forEach((warning) => console.warn(`Warning: ${warning}`));

  if (errors.length > 0) {
    console.error(`Question validation failed with ${errors.length} error(s):`);
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  const questionCount = Array.isArray(questions) ? questions.length : 0;
  console.log(`Validated ${questionCount} question(s) in questions.json.`);
  console.log(`Competencies: ${formatOrderedCategoryCounts(categoryCounts)}`);
  console.log(`Types: ${formatCounts(typeCounts)}`);
  console.log(`Scoring: ${formatCounts(scoringCounts)}`);
  console.log(`Top tags: ${formatTopTags(tagCounts)}`);
}

main();
