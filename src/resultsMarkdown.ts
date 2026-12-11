import { PASS_PERCENTAGE, type ExamResult, type QuestionOutcome } from "./scoring";

// Renders an Exam attempt's results as Markdown, so they can be pasted into a chat
// (for example with Claude) or a note to discuss the wrong answers.

const OUTCOME_LABEL: Record<QuestionOutcome, string> = {
  correct: "✅ Correct",
  partial: "🟡 Partially correct",
  wrong: "❌ Wrong",
};

/** Keeps question text from breaking the Markdown structure (tables, emphasis, line breaks). */
function inline(text: string): string {
  return text.replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|");
}

export function resultsToMarkdown(
  exam: ExamResult,
  flagged: ReadonlySet<number>,
  date: Date = new Date(),
): string {
  const notFullyCorrect = exam.questions.filter((r) => r.outcome !== "correct").length;
  const lines: string[] = [
    "# PSM II practice exam — results",
    "",
    `- **Date:** ${date.toISOString().slice(0, 16).replace("T", " ")} UTC`,
    `- **Score:** ${exam.percentage}% (${exam.score.toFixed(1)} of ${exam.maxScore} points) — ${
      exam.passed ? "passed" : "not passed"
    } (pass threshold ${PASS_PERCENTAGE}%)`,
    `- **Questions:** ${exam.questions.length - notFullyCorrect} correct, ${notFullyCorrect} not fully correct, ${flagged.size} flagged`,
    "",
    "## Score by competency",
    "",
    "| Competency | Points | Score |",
    "| --- | ---: | ---: |",
    ...exam.byCompetency.map(
      (c) => `| ${c.competency} | ${c.score.toFixed(1)} / ${c.maxScore} | ${c.percentage}% |`,
    ),
    "",
    "## Questions",
    "",
    "Legend: ✅ correct option · ❌ chosen but wrong · 👉 your answer",
  ];

  exam.questions.forEach((r, index) => {
    const q = r.question;
    const outcome =
      OUTCOME_LABEL[r.outcome] + (r.outcome === "partial" ? ` (${r.score.toFixed(2)} pt)` : "");
    lines.push(
      "",
      `### ${index + 1}. ${outcome}${flagged.has(index) ? " · 🚩 Flagged" : ""}`,
      "",
      `*Question #${q.id} · ${q.category}${q.type === "multiple" ? ` · select ${q.selectCount ?? q.correct.length}` : ""}*`,
      "",
      inline(q.question),
      "",
    );
    q.options.forEach((opt, idx) => {
      const isCorrect = q.correct.includes(idx);
      const isChosen = r.answer.includes(idx);
      const mark = isCorrect ? "✅" : isChosen ? "❌" : "▫️";
      lines.push(`- ${mark} ${inline(opt)}${isChosen ? " 👉 *your answer*" : ""}`);
    });
    if (r.answer.length === 0) lines.push("", "*Not answered.*");
    lines.push("", `> **Explanation:** ${inline(q.explanation)}`);
  });

  return lines.join("\n") + "\n";
}
