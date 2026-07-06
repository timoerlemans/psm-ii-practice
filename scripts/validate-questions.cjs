const fs = require("node:fs");
const path = require("node:path");

const QUESTIONS_PATH = path.join(__dirname, "..", "questions.json");
const ALLOWED_TYPES = new Set(["single", "multiple"]);
const ALLOWED_CATEGORIES = [
  "Scrum Mastery",
  "Coaching & Mentoring",
  "Facilitation",
  "Servant Leadership",
  "Organizational Agility",
  "Evidence-Based Management",
];
const ALLOWED_CATEGORY_SET = new Set(ALLOWED_CATEGORIES);

function readQuestions() {
  let fileText;
  try {
    fileText = fs.readFileSync(QUESTIONS_PATH, "utf8");
  } catch (error) {
    throw new Error(`Failed to read questions.json: ${error.message}`);
  }

  try {
    return JSON.parse(fileText);
  } catch (error) {
    throw new Error(`Failed to parse questions.json: ${error.message}`);
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function describeQuestion(questionItem, questionIndex) {
  return Number.isInteger(questionItem?.id)
    ? `question ${questionItem.id}`
    : `question at index ${questionIndex}`;
}

function validateQuestions(questions) {
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const validIds = [];
  const categoryCounts = new Map();

  if (!Array.isArray(questions)) {
    return {
      errors: ["questions.json must contain a top-level array."],
      warnings,
      categoryCounts,
    };
  }

  if (questions.length === 0) {
    errors.push("questions.json must contain at least one question.");
  }

  questions.forEach((questionItem, questionIndex) => {
    if (!isPlainObject(questionItem)) {
      errors.push(`question at index ${questionIndex}: must be an object.`);
      return;
    }

    const questionLabel = describeQuestion(questionItem, questionIndex);

    if (!Number.isInteger(questionItem.id) || questionItem.id <= 0) {
      errors.push(`${questionLabel}: id must be a positive integer.`);
    } else if (seenIds.has(questionItem.id)) {
      errors.push(`${questionLabel}: id must be unique.`);
    } else {
      seenIds.add(questionItem.id);
      validIds.push(questionItem.id);
    }

    if (!isNonEmptyString(questionItem.category)) {
      errors.push(`${questionLabel}: category must be a non-empty string.`);
    } else if (!ALLOWED_CATEGORY_SET.has(questionItem.category)) {
      errors.push(
        `${questionLabel}: category "${questionItem.category}" is not one of: ${ALLOWED_CATEGORIES.join(", ")}.`,
      );
    } else {
      categoryCounts.set(
        questionItem.category,
        (categoryCounts.get(questionItem.category) || 0) + 1,
      );
    }

    if (!isNonEmptyString(questionItem.question)) {
      errors.push(`${questionLabel}: question must be a non-empty string.`);
    }

    if (!isNonEmptyString(questionItem.explanation)) {
      errors.push(`${questionLabel}: explanation must be a non-empty string.`);
    }

    if (!ALLOWED_TYPES.has(questionItem.type)) {
      errors.push(`${questionLabel}: type must be either "single" or "multiple".`);
    }

    if (!Array.isArray(questionItem.options) || questionItem.options.length < 2) {
      errors.push(`${questionLabel}: options must contain at least two entries.`);
    } else {
      const normalizedOptions = new Set();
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
    }

    if (!Array.isArray(questionItem.correct) || questionItem.correct.length === 0) {
      errors.push(`${questionLabel}: correct must contain at least one answer index.`);
    } else {
      const correctIndices = new Set();
      questionItem.correct.forEach((answerIndex, correctIndex) => {
        if (!Number.isInteger(answerIndex)) {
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
      if (!Number.isInteger(questionItem.selectCount) || questionItem.selectCount < 2) {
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

  return { errors, warnings, categoryCounts };
}

function formatCategoryCounts(categoryCounts) {
  return ALLOWED_CATEGORIES.filter((categoryName) => categoryCounts.has(categoryName))
    .map((categoryName) => `${categoryName}: ${categoryCounts.get(categoryName)}`)
    .join("; ");
}

function main() {
  const questions = readQuestions();
  const { errors, warnings, categoryCounts } = validateQuestions(questions);

  warnings.forEach((warning) => console.warn(`Warning: ${warning}`));

  if (errors.length > 0) {
    console.error(`Question validation failed with ${errors.length} error(s):`);
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log(`Validated ${questions.length} question(s) in questions.json.`);
  console.log(`Categories: ${formatCategoryCounts(categoryCounts)}`);
}

main();
