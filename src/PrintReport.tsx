import { PASS_PERCENTAGE, type ExamResult, type QuestionOutcome } from "./scoring";

// Printable version of the review screen: hidden on screen, shown only when printing
// (see the `.print-only` rules in PSMExam's global styles). Every question is expanded,
// in black on white, so "Save as PDF" in the browser's print dialog gives a full report.

const OUTCOME_LABEL: Record<QuestionOutcome, string> = {
  correct: "Correct",
  partial: "Partially correct",
  wrong: "Wrong",
};

const OUTCOME_COLOR: Record<QuestionOutcome, string> = {
  correct: "#047857",
  partial: "#b45309",
  wrong: "#b91c1c",
};

interface PrintReportProps {
  exam: ExamResult;
  flagged: ReadonlySet<number>;
}

export default function PrintReport({ exam, flagged }: PrintReportProps) {
  const printedOn = new Date().toLocaleString(undefined, {
    dateStyle: "long",
    timeStyle: "short",
  });
  const notFullyCorrect = exam.questions.filter((r) => r.outcome !== "correct").length;

  return (
    <div
      className="print-only"
      style={{
        color: "#111",
        background: "#fff",
        fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: 11,
        lineHeight: 1.45,
      }}
    >
      <h1 style={{ fontSize: 20, margin: "0 0 2px" }}>PSM II practice exam — results</h1>
      <div style={{ color: "#555", marginBottom: 12 }}>Printed on {printedOn}</div>

      <div style={{ fontSize: 14, marginBottom: 4 }}>
        <strong>
          {exam.percentage}% — {exam.passed ? "Passed" : "Not passed"}
        </strong>{" "}
        ({exam.score.toFixed(1)} of {exam.maxScore} points; pass threshold {PASS_PERCENTAGE}%)
      </div>
      <div style={{ color: "#555", marginBottom: 12 }}>
        {exam.questions.length - notFullyCorrect} correct, {notFullyCorrect} not fully correct,{" "}
        {flagged.size} flagged
      </div>

      <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: 18 }}>
        <thead>
          <tr>
            <th style={cell(true)}>Competency</th>
            <th style={{ ...cell(true), textAlign: "right" }}>Points</th>
            <th style={{ ...cell(true), textAlign: "right" }}>Score</th>
          </tr>
        </thead>
        <tbody>
          {exam.byCompetency.map((c) => (
            <tr key={c.competency}>
              <td style={cell(false)}>{c.competency}</td>
              <td style={{ ...cell(false), textAlign: "right" }}>
                {c.score.toFixed(1)} / {c.maxScore}
              </td>
              <td style={{ ...cell(false), textAlign: "right" }}>{c.percentage}%</td>
            </tr>
          ))}
        </tbody>
      </table>

      {exam.questions.map((r, index) => {
        const q = r.question;
        return (
          <section
            key={q.id}
            style={{
              breakInside: "avoid",
              borderTop: "1px solid #ccc",
              padding: "10px 0",
            }}
          >
            <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
              <strong>Question {index + 1}</strong>
              <span style={{ color: "#555" }}>
                #{q.id} · {q.category}
              </span>
              <strong style={{ color: OUTCOME_COLOR[r.outcome] }}>
                {OUTCOME_LABEL[r.outcome]}
                {r.outcome === "partial" && ` (${r.score.toFixed(2)} pt)`}
              </strong>
              {flagged.has(index) && <span>🚩 Flagged</span>}
            </div>
            <p style={{ margin: "6px 0" }}>{q.question}</p>
            {q.type === "multiple" && (
              <div style={{ color: "#555", marginBottom: 4 }}>Select {q.selectCount}.</div>
            )}
            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 6px" }}>
              {q.options.map((opt, idx) => {
                const isCorrect = q.correct.includes(idx);
                const isChosen = r.answer.includes(idx);
                return (
                  <li
                    key={idx}
                    style={{
                      display: "flex",
                      gap: 6,
                      padding: "2px 0",
                      color: isCorrect ? "#047857" : isChosen ? "#b91c1c" : "#333",
                      fontWeight: isCorrect ? 600 : 400,
                    }}
                  >
                    <span style={{ flexShrink: 0, width: 14 }}>
                      {isCorrect ? "✓" : isChosen ? "✗" : "·"}
                    </span>
                    <span>
                      {opt}
                      {isChosen && <em style={{ fontWeight: 400 }}> — your answer</em>}
                    </span>
                  </li>
                );
              })}
            </ul>
            {r.answer.length === 0 && (
              <div style={{ color: "#b91c1c", marginBottom: 4 }}>Not answered.</div>
            )}
            <div
              style={{ background: "#f3f6fa", padding: "6px 8px", borderLeft: "3px solid #3182ce" }}
            >
              <strong>Explanation:</strong> {q.explanation}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function cell(header: boolean) {
  return {
    textAlign: "left" as const,
    padding: "3px 6px",
    borderBottom: header ? "1px solid #999" : "1px solid #e5e5e5",
    fontWeight: header ? 700 : 400,
  };
}
