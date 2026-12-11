import { useState, useEffect, useCallback, useRef, type MouseEvent } from "react";

import { PASS_PERCENTAGE, scoreExam, type QuestionOutcome } from "./scoring";
import { shuffleArray, shuffleOptions } from "./shuffle";
import { resultsToMarkdown } from "./resultsMarkdown";
import {
  QUESTION_CATEGORIES,
  type AnswerMap,
  type Phase,
  type Question,
  type QuestionCategory,
  type SavedExamState,
} from "./types";

const EXAM_SIZE = 30;

let _questionsCache: Question[] | null = null;
async function loadQuestions(): Promise<Question[]> {
  if (_questionsCache) return _questionsCache;
  const resp = await fetch(`${import.meta.env.BASE_URL}questions.json`);
  if (!resp.ok) throw new Error("Failed to load questions (" + resp.status + ")");
  _questionsCache = (await resp.json()) as Question[];
  return _questionsCache;
}

const TOTAL_TIME = 90 * 60;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function hasAnswer(answer: unknown): answer is number[] {
  return Array.isArray(answer) && answer.length > 0;
}

function getAnsweredCount(answers: AnswerMap): number {
  return Object.values(answers).filter(hasAnswer).length;
}

interface StartScreenProps {
  onStart: () => void;
}

function StartScreen({ onStart }: StartScreenProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(145deg, #0a0e1a 0%, #121930 50%, #0d1224 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 680, width: "100%", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            background: "rgba(99, 179, 237, 0.08)",
            border: "1px solid rgba(99, 179, 237, 0.15)",
            borderRadius: 100,
            padding: "8px 20px",
            marginBottom: 32,
          }}
        >
          <span style={{ fontSize: 18 }}>🎯</span>
          <span
            style={{
              color: "#63b3ed",
              fontSize: 13,
              fontWeight: 600,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            Practice Exam
          </span>
        </div>
        <h1
          style={{
            fontSize: "clamp(36px, 5vw, 56px)",
            fontWeight: 800,
            color: "#fff",
            margin: "0 0 12px 0",
            lineHeight: 1.1,
            letterSpacing: -1,
          }}
        >
          PSM-II
        </h1>
        <p
          style={{
            fontSize: "clamp(16px, 2.5vw, 22px)",
            color: "rgba(255,255,255,0.5)",
            margin: "0 0 48px 0",
            fontWeight: 400,
          }}
        >
          Professional Scrum Master II
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 16,
            marginBottom: 48,
          }}
        >
          {[
            { icon: "📝", label: "30 questions", sub: "Randomized from pool" },
            { icon: "⏱️", label: "90 minutes", sub: "~3 min per question" },
            { icon: "✅", label: `${PASS_PERCENTAGE}% to pass`, sub: "Partial credit supported" },
          ].map((item, i) => (
            <div
              key={i}
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.06)",
                borderRadius: 16,
                padding: "24px 16px",
              }}
            >
              <div style={{ fontSize: 28, marginBottom: 10 }}>{item.icon}</div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 16, marginBottom: 4 }}>
                {item.label}
              </div>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 12 }}>{item.sub}</div>
            </div>
          ))}
        </div>
        <div
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16,
            padding: "24px 28px",
            marginBottom: 24,
            textAlign: "left",
          }}
        >
          <div
            style={{
              color: "rgba(255,255,255,0.5)",
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            Competencies
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {QUESTION_CATEGORIES.map((t) => (
              <span
                key={t}
                style={{
                  background: "rgba(99,179,237,0.08)",
                  border: "1px solid rgba(99,179,237,0.12)",
                  color: "#63b3ed",
                  fontSize: 12,
                  fontWeight: 500,
                  borderRadius: 8,
                  padding: "6px 12px",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div
          style={{
            background: "rgba(251,191,36,0.06)",
            border: "1px solid rgba(251,191,36,0.12)",
            borderRadius: 12,
            padding: "16px 20px",
            marginBottom: 40,
            textAlign: "left",
          }}
        >
          <span style={{ color: "#fbbf24", fontSize: 13, lineHeight: 1.6 }}>
            ⚠️ <strong>Note:</strong> PSM-II questions are scenario-based. There is often more than
            one plausible answer — choose the response that best reflects Professional Scrum and the
            Scrum Master's accountability.
          </span>
        </div>
        <button
          onClick={onStart}
          className="start-btn"
          style={{
            background: "linear-gradient(135deg, #3182ce 0%, #2563eb 100%)",
            color: "#fff",
            border: "none",
            borderRadius: 14,
            padding: "18px 48px",
            fontSize: 17,
            fontWeight: 700,
            cursor: "pointer",
            letterSpacing: 0.3,
            boxShadow: "0 4px 24px rgba(49, 130, 206, 0.35)",
            transition: "all 0.2s",
          }}
        >
          Start exam →
        </button>
        <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 12, marginTop: 16 }}>
          Based on the Scrum Guide 2020 · PSM-II Assessment by Scrum.org
        </p>
      </div>
    </div>
  );
}

interface ErrorScreenProps {
  message: string;
  onRetry: () => void;
  onBackToStart: () => void;
}

function ErrorScreen({ message, onRetry, onBackToStart }: ErrorScreenProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(145deg, #0a0e1a 0%, #121930 50%, #0d1224 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div
        role="alert"
        style={{
          maxWidth: 520,
          width: "100%",
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(248,113,113,0.18)",
          borderRadius: 16,
          padding: "32px 28px",
          textAlign: "center",
        }}
      >
        <h1 style={{ color: "#fff", fontSize: 28, margin: "0 0 12px 0" }}>
          Could not load the exam
        </h1>
        <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 15, lineHeight: 1.6, margin: 0 }}>
          {message}
        </p>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 28,
          }}
        >
          <button
            onClick={onRetry}
            style={{
              background: "linear-gradient(135deg, #3182ce 0%, #2563eb 100%)",
              color: "#fff",
              border: "none",
              borderRadius: 12,
              padding: "12px 24px",
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          <button
            onClick={onBackToStart}
            style={{
              background: "rgba(255,255,255,0.04)",
              color: "rgba(255,255,255,0.65)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 12,
              padding: "12px 24px",
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Back to start
          </button>
        </div>
      </div>
    </div>
  );
}

interface CategoryColor {
  bg: string;
  border: string;
  text: string;
}

interface QuestionCardProps {
  question: Question;
  currentAnswer?: number[];
  onAnswer: (answer: number[]) => void;
  index: number;
  total: number;
}

function QuestionCard({ question, currentAnswer, onAnswer, index, total }: QuestionCardProps) {
  const isMultiple = question.type === "multiple";
  const selected = currentAnswer || [];
  const maxSelections =
    isMultiple && typeof question.selectCount === "number" && Number.isInteger(question.selectCount)
      ? question.selectCount
      : null;
  const selectionLimitReached = maxSelections !== null && selected.length >= maxSelections;
  const toggleOption = (optionIndex: number) => {
    if (isMultiple) {
      const isSelected = selected.includes(optionIndex);
      if (!isSelected && selectionLimitReached) return;
      const nextAnswer = isSelected
        ? selected.filter((selectedIndex) => selectedIndex !== optionIndex)
        : [...selected, optionIndex];
      onAnswer(nextAnswer);
    } else {
      onAnswer([optionIndex]);
    }
  };
  const multipleStatusText =
    maxSelections === null
      ? null
      : selected.length === maxSelections
        ? `Selected ${selected.length} of ${maxSelections}. Deselect an option to choose another.`
        : `Selected ${selected.length} of ${maxSelections}. Choose ${maxSelections - selected.length} more.`;
  const catColors: Record<QuestionCategory, CategoryColor> = {
    "Understanding and Applying the Scrum Framework": {
      bg: "rgba(129,140,248,0.08)",
      border: "rgba(129,140,248,0.2)",
      text: "#818cf8",
    },
    "Developing People and Teams": {
      bg: "rgba(52,211,153,0.08)",
      border: "rgba(52,211,153,0.2)",
      text: "#34d399",
    },
    "Managing Products with Agility": {
      bg: "rgba(251,191,36,0.08)",
      border: "rgba(251,191,36,0.2)",
      text: "#fbbf24",
    },
    "Developing and Delivering Products Professionally": {
      bg: "rgba(244,114,182,0.08)",
      border: "rgba(244,114,182,0.2)",
      text: "#f472b6",
    },
    "Evolving the Agile Organization": {
      bg: "rgba(99,179,237,0.08)",
      border: "rgba(99,179,237,0.2)",
      text: "#63b3ed",
    },
  };
  const cs = catColors[question.category];
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.025)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 20,
        padding: "clamp(20px, 4vw, 36px)",
        maxWidth: 780,
        width: "100%",
        margin: "0 auto",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            background: cs.bg,
            border: `1px solid ${cs.border}`,
            color: cs.text,
            fontSize: 11,
            fontWeight: 600,
            borderRadius: 6,
            padding: "4px 10px",
            letterSpacing: 0.5,
          }}
        >
          {question.category}
        </span>
        <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 12 }}>
          Question {index + 1} of {total}
        </span>
        {isMultiple && (
          <span
            style={{
              background: "rgba(251,191,36,0.08)",
              border: "1px solid rgba(251,191,36,0.15)",
              color: "#fbbf24",
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 6,
              padding: "4px 10px",
            }}
          >
            Choose {question.selectCount}
          </span>
        )}
      </div>
      <h2
        style={{
          color: "#fff",
          fontSize: "clamp(16px, 2.2vw, 20px)",
          fontWeight: 600,
          lineHeight: 1.5,
          margin: "0 0 28px 0",
        }}
      >
        {question.question}
      </h2>
      <div
        role={isMultiple ? "group" : "radiogroup"}
        aria-label={`Options for question ${index + 1}`}
        style={{ display: "flex", flexDirection: "column", gap: 10 }}
      >
        {question.options.map((opt, idx) => {
          const isSel = selected.includes(idx);
          const isDisabled = isMultiple && !isSel && selectionLimitReached;
          return (
            <button
              key={idx}
              role={isMultiple ? "checkbox" : "radio"}
              aria-checked={isSel}
              disabled={isDisabled}
              onClick={() => toggleOption(idx)}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 14,
                padding: "14px 18px",
                borderRadius: 12,
                border: isSel
                  ? "1px solid rgba(99,179,237,0.4)"
                  : "1px solid rgba(255,255,255,0.06)",
                background: isSel ? "rgba(99,179,237,0.08)" : "rgba(255,255,255,0.015)",
                cursor: isDisabled ? "not-allowed" : "pointer",
                opacity: isDisabled ? 0.45 : 1,
                textAlign: "left",
                transition: "all 0.15s",
                color: "#fff",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0,
                  width: 24,
                  height: 24,
                  borderRadius: isMultiple ? 6 : 12,
                  border: isSel ? "2px solid #63b3ed" : "2px solid rgba(255,255,255,0.15)",
                  background: isSel ? "#63b3ed" : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginTop: 1,
                  fontSize: 13,
                  fontWeight: 700,
                  color: isSel ? "#0a0e1a" : "rgba(255,255,255,0.3)",
                }}
              >
                {isSel ? "✓" : String.fromCharCode(65 + idx)}
              </span>
              <span
                style={{
                  fontSize: 15,
                  lineHeight: 1.5,
                  color: isSel ? "#fff" : "rgba(255,255,255,0.7)",
                }}
              >
                {opt}
              </span>
            </button>
          );
        })}
        {multipleStatusText && (
          <div
            role="status"
            aria-live="polite"
            style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 2 }}
          >
            {multipleStatusText}
          </div>
        )}
      </div>
    </div>
  );
}

type ReviewFilter = "all" | "wrong" | "correct" | "flagged";

const COPY_BUTTON_STYLE = {
  background: "rgba(255,255,255,0.04)",
  color: "rgba(255,255,255,0.75)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 12,
  padding: "14px 24px",
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
} as const;

type CopyStatus = "idle" | "copied" | "failed";

/** Copies the results as Markdown; shows the text to copy by hand when the clipboard is unavailable. */
function CopyResultsButton({ getMarkdown }: { getMarkdown: () => string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const [text, setText] = useState("");

  const copy = async () => {
    const markdown = getMarkdown();
    setText(markdown);
    try {
      await navigator.clipboard.writeText(markdown);
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 2500);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
      <button onClick={copy} style={COPY_BUTTON_STYLE} aria-live="polite">
        {status === "copied" ? "✓ Copied to clipboard" : "📋 Copy results as Markdown"}
      </button>
      {status === "failed" && (
        <textarea
          readOnly
          value={text}
          aria-label="Results as Markdown"
          onFocus={(e) => e.currentTarget.select()}
          autoFocus
          style={{
            width: "min(820px, 90vw)",
            height: 240,
            background: "rgba(0,0,0,0.3)",
            color: "rgba(255,255,255,0.8)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 8,
            padding: 12,
            fontFamily: "ui-monospace, monospace",
            fontSize: 12,
          }}
        />
      )}
      {status === "failed" && (
        <span style={{ color: "rgba(255,255,255,0.5)", fontSize: 12 }}>
          Copying is not allowed here; select the text above and copy it with Ctrl+C.
        </span>
      )}
    </div>
  );
}

const OUTCOME_STYLE: Record<QuestionOutcome, { icon: string; tint: string; border: string }> = {
  correct: { icon: "✓", tint: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.12)" },
  partial: { icon: "◐", tint: "rgba(251,191,36,0.12)", border: "rgba(251,191,36,0.18)" },
  wrong: { icon: "✗", tint: "rgba(248,113,113,0.12)", border: "rgba(248,113,113,0.12)" },
};

function scoreColor(percentage: number): string {
  if (percentage >= PASS_PERCENTAGE) return "#34d399";
  if (percentage >= 70) return "#fbbf24";
  return "#f87171";
}

interface ReviewScreenProps {
  questions: Question[];
  answers: AnswerMap;
  flagged: number[];
  onRetry: () => void;
  onBackToStart: () => void;
}

function ReviewScreen({ questions, answers, flagged, onRetry, onBackToStart }: ReviewScreenProps) {
  const flaggedSet = new Set<number>(flagged || []);
  const exam = scoreExam(questions, answers);
  const results = exam.questions.map((entry, index) => ({
    ...entry,
    isFlagged: flaggedSet.has(index),
  }));
  const { score, maxScore, percentage: pct, passed } = exam;
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const isNotFullyCorrect = (r: (typeof results)[number]) => r.outcome !== "correct";
  const filtered =
    filter === "all"
      ? results
      : filter === "wrong"
        ? results.filter(isNotFullyCorrect)
        : filter === "correct"
          ? results.filter((r) => r.outcome === "correct")
          : results.filter((r) => r.isFlagged);

  const getMarkdown = () => resultsToMarkdown(exam, flaggedSet);

  return (
    <>
      <div
        style={{
          minHeight: "100vh",
          background: "linear-gradient(145deg, #0a0e1a 0%, #121930 50%, #0d1224 100%)",
          padding: "clamp(16px, 4vw, 40px)",
          fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
        }}
      >
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <CopyResultsButton getMarkdown={getMarkdown} />
          </div>
          <div style={{ textAlign: "center", padding: "32px 24px 48px", marginBottom: 32 }}>
            <div
              style={{
                fontSize: "clamp(56px, 10vw, 80px)",
                fontWeight: 800,
                color: passed ? "#34d399" : "#f87171",
                lineHeight: 1,
              }}
            >
              {pct}%
            </div>
            <div style={{ fontSize: 20, color: "rgba(255,255,255,0.5)", marginTop: 8 }}>
              {score.toFixed(1)} of {maxScore} points
            </div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                marginTop: 20,
                padding: "10px 24px",
                borderRadius: 100,
                background: passed ? "rgba(52,211,153,0.1)" : "rgba(248,113,113,0.1)",
                border: `1px solid ${passed ? "rgba(52,211,153,0.2)" : "rgba(248,113,113,0.2)"}`,
              }}
            >
              <span style={{ fontSize: 20 }}>{passed ? "🎉" : "📚"}</span>
              <span
                style={{ color: passed ? "#34d399" : "#f87171", fontWeight: 700, fontSize: 15 }}
              >
                {passed ? "Passed!" : `Not passed (minimum ${PASS_PERCENTAGE}% required)`}
              </span>
            </div>
          </div>
          <div
            style={{
              background: "rgba(255,255,255,0.025)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 16,
              padding: 24,
              marginBottom: 32,
            }}
          >
            <div
              style={{
                color: "rgba(255,255,255,0.4)",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: 1.2,
                textTransform: "uppercase",
                marginBottom: 16,
              }}
            >
              Score by competency
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {exam.byCompetency.map((stats) => {
                const cat = stats.competency;
                const cp = stats.percentage;
                return (
                  <div key={cat}>
                    <div
                      style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}
                    >
                      <span style={{ color: "rgba(255,255,255,0.7)", fontSize: 13 }}>{cat}</span>
                      <span
                        style={{
                          color: scoreColor(cp),
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        {stats.score.toFixed(1)}/{stats.maxScore} ({cp}%)
                      </span>
                    </div>
                    <div
                      style={{ height: 4, borderRadius: 2, background: "rgba(255,255,255,0.06)" }}
                    >
                      <div
                        style={{
                          height: "100%",
                          borderRadius: 2,
                          width: `${cp}%`,
                          background: scoreColor(cp),
                          transition: "width 0.5s",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
            {(
              [
                { key: "all", label: `All (${results.length})` },
                { key: "wrong", label: `Wrong (${results.filter(isNotFullyCorrect).length})` },
                {
                  key: "correct",
                  label: `Correct (${results.filter((r) => r.outcome === "correct").length})`,
                },
                {
                  key: "flagged",
                  label: `🚩 Flagged (${results.filter((r) => r.isFlagged).length})`,
                },
              ] satisfies Array<{ key: ReviewFilter; label: string }>
            ).map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                style={{
                  padding: "8px 18px",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  border:
                    filter === f.key
                      ? "1px solid rgba(99,179,237,0.3)"
                      : "1px solid rgba(255,255,255,0.06)",
                  background: filter === f.key ? "rgba(99,179,237,0.1)" : "rgba(255,255,255,0.02)",
                  color: filter === f.key ? "#63b3ed" : "rgba(255,255,255,0.5)",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {filtered.map((r) => {
              const q = r.question;
              const outcomeStyle = OUTCOME_STYLE[r.outcome];
              const exp = expandedId === q.id;
              return (
                <div
                  key={q.id}
                  style={{
                    background: "rgba(255,255,255,0.02)",
                    border: `1px solid ${outcomeStyle.border}`,
                    borderRadius: 14,
                    overflow: "hidden",
                  }}
                >
                  <button
                    aria-controls={`review-question-${q.id}`}
                    aria-expanded={exp}
                    onClick={() => setExpandedId(exp ? null : q.id)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "16px 20px",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      textAlign: "left",
                      color: "#fff",
                    }}
                  >
                    <span
                      style={{
                        flexShrink: 0,
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: outcomeStyle.tint,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                      }}
                    >
                      {outcomeStyle.icon}
                    </span>
                    <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", flexShrink: 0 }}>
                      #{q.id}
                    </span>
                    {r.outcome === "partial" && (
                      <span style={{ fontSize: 12, color: "#fbbf24", flexShrink: 0 }}>
                        {r.score.toFixed(2)} pt
                      </span>
                    )}
                    {r.isFlagged && <span style={{ fontSize: 12, flexShrink: 0 }}>🚩</span>}
                    <span
                      style={{
                        flex: 1,
                        fontSize: 14,
                        color: "rgba(255,255,255,0.8)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: exp ? "normal" : "nowrap",
                      }}
                    >
                      {q.question}
                    </span>
                    <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 18, flexShrink: 0 }}>
                      {exp ? "−" : "+"}
                    </span>
                  </button>
                  {exp && (
                    <div
                      id={`review-question-${q.id}`}
                      style={{
                        padding: "0 20px 20px",
                        borderTop: "1px solid rgba(255,255,255,0.04)",
                      }}
                    >
                      <div style={{ paddingTop: 16 }}>
                        {q.options.map((opt, idx) => {
                          const isC = q.correct.includes(idx),
                            isU = r.answer.includes(idx);
                          let bg = "transparent",
                            bd = "1px solid rgba(255,255,255,0.04)";
                          if (isC && isU) {
                            bg = "rgba(52,211,153,0.08)";
                            bd = "1px solid rgba(52,211,153,0.2)";
                          } else if (isC) {
                            bg = "rgba(52,211,153,0.05)";
                            bd = "1px solid rgba(52,211,153,0.15)";
                          } else if (isU) {
                            bg = "rgba(248,113,113,0.08)";
                            bd = "1px solid rgba(248,113,113,0.2)";
                          }
                          return (
                            <div
                              key={idx}
                              style={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 10,
                                padding: "10px 14px",
                                borderRadius: 8,
                                background: bg,
                                border: bd,
                                marginBottom: 6,
                                fontSize: 14,
                                lineHeight: 1.5,
                              }}
                            >
                              <span style={{ flexShrink: 0, width: 20, textAlign: "center" }}>
                                {isC && isU ? "✅" : isC ? "✅" : isU ? "❌" : ""}
                              </span>
                              <span
                                style={{
                                  color: isC
                                    ? "#34d399"
                                    : isU
                                      ? "#f87171"
                                      : "rgba(255,255,255,0.5)",
                                }}
                              >
                                {opt}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div
                        style={{
                          marginTop: 14,
                          padding: "14px 16px",
                          background: "rgba(99,179,237,0.05)",
                          border: "1px solid rgba(99,179,237,0.1)",
                          borderRadius: 10,
                          fontSize: 13,
                          lineHeight: 1.6,
                          color: "rgba(255,255,255,0.65)",
                        }}
                      >
                        <strong style={{ color: "#63b3ed" }}>Explanation:</strong> {q.explanation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              marginTop: 40,
              paddingBottom: 40,
              flexWrap: "wrap",
            }}
          >
            <CopyResultsButton getMarkdown={getMarkdown} />
            <button
              onClick={onRetry}
              style={{
                background: "linear-gradient(135deg, #3182ce 0%, #2563eb 100%)",
                color: "#fff",
                border: "none",
                borderRadius: 12,
                padding: "14px 32px",
                fontSize: 15,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 4px 20px rgba(49,130,206,0.3)",
              }}
            >
              Try again
            </button>
            <button
              onClick={onBackToStart}
              style={{
                background: "rgba(255,255,255,0.04)",
                color: "rgba(255,255,255,0.6)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 12,
                padding: "14px 32px",
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Back to start
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

const STORAGE_KEY = "psm-exam-state";
function isSavedExamState(value: unknown): value is SavedExamState {
  if (!value || typeof value !== "object") return false;

  const state = value as Partial<SavedExamState>;
  return typeof state.phase === "string" && Array.isArray(state.questions);
}

async function saveState(state: SavedExamState): Promise<void> {
  try {
    if (window.storage) {
      await window.storage.set(STORAGE_KEY, JSON.stringify(state));
    }
  } catch (e) {
    console.warn("Failed to save exam state:", e);
  }
}
async function loadState(): Promise<SavedExamState | null> {
  try {
    if (window.storage) {
      const r = await window.storage.get(STORAGE_KEY);
      if (!r) return null;
      const parsed = JSON.parse(r.value) as unknown;
      if (!isSavedExamState(parsed)) return null;
      return parsed;
    }
  } catch (e) {
    console.warn("Failed to load exam state:", e);
  }
  return null;
}
async function clearState(): Promise<void> {
  try {
    if (window.storage) {
      await window.storage.delete(STORAGE_KEY);
    }
  } catch (e) {
    console.warn("Failed to clear exam state:", e);
  }
}

export default function PSMExam() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [showNav, setShowNav] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const navDialogRef = useRef<HTMLDivElement | null>(null);
  const initialized = useRef(false);

  const saveTimerRef = useRef<number | null>(null);
  const timeLeftRef = useRef(TOTAL_TIME);
  timeLeftRef.current = timeLeft;

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    loadState().then((saved) => {
      if (
        saved &&
        saved.phase &&
        saved.phase !== "start" &&
        saved.questions &&
        saved.questions.length > 0
      ) {
        const validQ = Math.min(Math.max(0, saved.currentQ || 0), saved.questions.length - 1);
        const validTime =
          typeof saved.timeLeft === "number"
            ? Math.min(Math.max(0, saved.timeLeft), TOTAL_TIME)
            : TOTAL_TIME;
        setQuestions(saved.questions);
        setCurrentQ(validQ);
        setAnswers(saved.answers || {});
        setTimeLeft(validTime);
        setFlagged(new Set(saved.flagged || []));
        setPhase(saved.phase);
      } else {
        setPhase("start");
      }
    });
  }, []);

  const doSave = useCallback(() => {
    saveState({
      phase,
      questions,
      currentQ,
      answers,
      timeLeft: timeLeftRef.current,
      flagged: Array.from(flagged),
    });
  }, [phase, questions, currentQ, answers, flagged]);

  useEffect(() => {
    if (phase === "loading") return;
    if (phase === "start") {
      clearState();
      return;
    }
    doSave();
  }, [phase, doSave]);

  // Save timer periodically (every 30s) instead of every tick
  useEffect(() => {
    if (phase !== "exam") return;
    saveTimerRef.current = window.setInterval(() => {
      doSave();
    }, 30000);
    return () => {
      if (saveTimerRef.current !== null) window.clearInterval(saveTimerRef.current);
    };
  }, [phase, doSave]);

  const startExam = useCallback(() => {
    setLoadError(null);
    setPhase("loading");
    loadQuestions()
      .then((allQuestions) => {
        const selected = shuffleArray(allQuestions)
          .slice(0, EXAM_SIZE)
          .map((question) => shuffleOptions(question));
        setQuestions(selected);
        setCurrentQ(0);
        setAnswers({});
        setTimeLeft(TOTAL_TIME);
        setFlagged(new Set());
        setPhase("exam");
      })
      .catch((err) => {
        console.error("Failed to load questions:", err);
        setLoadError("The question pool could not be loaded. Check your connection and try again.");
        setPhase("error");
      });
  }, []);

  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;

  useEffect(() => {
    if (phase === "exam") {
      timerRef.current = window.setInterval(() => {
        if (phaseRef.current !== "exam") {
          if (timerRef.current !== null) window.clearInterval(timerRef.current);
          return;
        }
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current !== null) window.clearInterval(timerRef.current);
            setPhase("review");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
      };
    }
  }, [phase]);

  useEffect(() => {
    if (!showNav) return;

    const dialogElement = navDialogRef.current;
    const previouslyFocusedElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const getFocusableElements = () =>
      dialogElement
        ? Array.from(dialogElement.querySelectorAll<HTMLElement>(focusableSelector)).filter(
            (element) =>
              !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true",
          )
        : [];

    getFocusableElements()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setShowNav(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocusedElement) {
        previouslyFocusedElement.focus();
      }
    };
  }, [showNav]);

  const finishExam = useCallback(() => {
    const unansweredCount = questions.length - getAnsweredCount(answers);
    if (unansweredCount > 0) {
      const shouldSubmit = window.confirm(
        `You still have ${unansweredCount} unanswered question${unansweredCount === 1 ? "" : "s"}. Submit anyway?`,
      );
      if (!shouldSubmit) return;
    }

    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (saveTimerRef.current !== null) window.clearInterval(saveTimerRef.current);
    setPhase("review");
  }, [answers, questions.length]);

  const globalStyles = (
    <style>{`
      @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
      * { box-sizing: border-box; }
      button { font-family: inherit; }
      button:focus-visible { outline: 2px solid #63b3ed; outline-offset: 2px; }
      .start-btn:hover { transform: translateY(-2px); }
      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
    `}</style>
  );

  if (phase === "loading")
    return (
      <>
        {globalStyles}
        <div
          style={{
            minHeight: "100vh",
            background: "linear-gradient(145deg, #0a0e1a 0%, #121930 50%, #0d1224 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'DM Sans', system-ui, sans-serif",
          }}
        >
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 16 }}>Loading...</div>
        </div>
      </>
    );
  if (phase === "start")
    return (
      <>
        {globalStyles}
        <StartScreen onStart={startExam} />
      </>
    );
  if (phase === "error")
    return (
      <>
        {globalStyles}
        <ErrorScreen
          message={loadError || "The exam could not be loaded. Please try again."}
          onRetry={startExam}
          onBackToStart={() => {
            setLoadError(null);
            setPhase("start");
          }}
        />
      </>
    );
  if (phase === "review")
    return (
      <>
        {globalStyles}
        <ReviewScreen
          questions={questions}
          answers={answers}
          flagged={Array.from(flagged)}
          onRetry={startExam}
          onBackToStart={() => setPhase("start")}
        />
      </>
    );

  const q = questions[currentQ];
  if (!q) {
    return (
      <>
        {globalStyles}
        <ErrorScreen
          message="The current question could not be found. Please start a new exam."
          onRetry={startExam}
          onBackToStart={() => setPhase("start")}
        />
      </>
    );
  }

  const answeredCount = getAnsweredCount(answers);
  const isUrgent = timeLeft < 300;
  const progress = ((currentQ + 1) / questions.length) * 100;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(145deg, #0a0e1a 0%, #121930 50%, #0d1224 100%)",
        fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "rgba(10,14,26,0.9)",
          backdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(255,255,255,0.04)",
        }}
      >
        <div
          style={{
            maxWidth: 820,
            margin: "0 auto",
            padding: "12px clamp(16px, 4vw, 24px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span
              role="timer"
              aria-live="off"
              aria-label={`Time remaining: ${formatTime(timeLeft)}`}
              style={{
                color: isUrgent ? "#f87171" : "rgba(255,255,255,0.7)",
                fontWeight: 700,
                fontSize: 18,
                fontVariantNumeric: "tabular-nums",
                animation: isUrgent ? "pulse 1s infinite" : "none",
              }}
            >
              {formatTime(timeLeft)}
            </span>
            <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>
              {answeredCount}/{questions.length} answered
            </span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setShowNav(!showNav)}
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8,
                padding: "8px 14px",
                color: "rgba(255,255,255,0.6)",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Overview
            </button>
            <button
              onClick={finishExam}
              style={{
                background:
                  answeredCount === questions.length
                    ? "linear-gradient(135deg, #3182ce, #2563eb)"
                    : "rgba(255,255,255,0.04)",
                border:
                  answeredCount === questions.length ? "none" : "1px solid rgba(255,255,255,0.08)",
                borderRadius: 8,
                padding: "8px 14px",
                color: answeredCount === questions.length ? "#fff" : "rgba(255,255,255,0.5)",
                cursor: "pointer",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Submit
            </button>
          </div>
        </div>
        <div style={{ height: 2, background: "rgba(255,255,255,0.03)" }}>
          <div
            role="progressbar"
            aria-label="Exam progress"
            aria-valuemin={1}
            aria-valuemax={questions.length}
            aria-valuenow={currentQ + 1}
            style={{
              height: "100%",
              width: `${progress}%`,
              background: "linear-gradient(90deg, #3182ce, #63b3ed)",
              transition: "width 0.3s",
            }}
          />
        </div>
      </div>

      {showNav && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="question-navigator-title"
          ref={navDialogRef}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
          onClick={() => setShowNav(false)}
        >
          <div
            style={{
              background: "#121930",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 20,
              padding: 28,
              maxWidth: 520,
              width: "100%",
              maxHeight: "80vh",
              overflow: "auto",
            }}
            onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <h3 id="question-navigator-title" style={{ color: "#fff", margin: 0, fontSize: 18 }}>
                Question Navigator
              </h3>
              <button
                aria-label="Close question navigator"
                onClick={() => setShowNav(false)}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "none",
                  borderRadius: 8,
                  padding: "6px 12px",
                  color: "rgba(255,255,255,0.5)",
                  cursor: "pointer",
                  fontSize: 18,
                }}
              >
                ×
              </button>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(44px, 1fr))",
                gap: 6,
              }}
            >
              {questions.map((_, i) => {
                const ans = hasAnswer(answers[i]),
                  cur = i === currentQ,
                  fl = flagged.has(i);
                return (
                  <button
                    key={i}
                    onClick={() => {
                      setCurrentQ(i);
                      setShowNav(false);
                    }}
                    style={{
                      width: "100%",
                      aspectRatio: "1",
                      borderRadius: 8,
                      border: cur ? "2px solid #63b3ed" : "1px solid rgba(255,255,255,0.06)",
                      background: ans
                        ? fl
                          ? "rgba(251,191,36,0.15)"
                          : "rgba(99,179,237,0.12)"
                        : "rgba(255,255,255,0.02)",
                      color: ans ? "#fff" : "rgba(255,255,255,0.3)",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                    }}
                  >
                    {i + 1}
                    {fl && (
                      <span style={{ position: "absolute", top: -2, right: -2, fontSize: 8 }}>
                        🚩
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 16, flexWrap: "wrap" }}>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: "rgba(99,179,237,0.12)",
                    display: "inline-block",
                  }}
                />{" "}
                Answered
              </span>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    display: "inline-block",
                  }}
                />{" "}
                Unanswered
              </span>
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 11,
                  color: "rgba(255,255,255,0.4)",
                }}
              >
                <span
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: "rgba(251,191,36,0.15)",
                    display: "inline-block",
                  }}
                />{" "}
                Flagged
              </span>
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          padding: "clamp(16px, 4vw, 40px) clamp(16px, 4vw, 24px)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <QuestionCard
          question={q}
          currentAnswer={answers[currentQ]}
          onAnswer={(answer) =>
            setAnswers((previousAnswers) => {
              if (answer.length === 0) {
                const nextAnswers = { ...previousAnswers };
                delete nextAnswers[currentQ];
                return nextAnswers;
              }
              return { ...previousAnswers, [currentQ]: answer };
            })
          }
          index={currentQ}
          total={questions.length}
        />
        <div
          style={{
            maxWidth: 780,
            width: "100%",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            paddingBottom: 24,
          }}
        >
          <button
            aria-label="Previous question"
            onClick={() => setCurrentQ(Math.max(0, currentQ - 1))}
            disabled={currentQ === 0}
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 10,
              padding: "12px 20px",
              color: currentQ === 0 ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.6)",
              fontSize: 14,
              fontWeight: 600,
              cursor: currentQ === 0 ? "not-allowed" : "pointer",
            }}
          >
            ← Previous
          </button>
          <button
            aria-label={
              flagged.has(currentQ) ? "Unflag this question" : "Flag this question for review"
            }
            aria-pressed={flagged.has(currentQ)}
            onClick={() => {
              const nf = new Set(flagged);
              if (nf.has(currentQ)) nf.delete(currentQ);
              else nf.add(currentQ);
              setFlagged(nf);
            }}
            style={{
              background: flagged.has(currentQ) ? "rgba(251,191,36,0.1)" : "rgba(255,255,255,0.02)",
              border: flagged.has(currentQ)
                ? "1px solid rgba(251,191,36,0.2)"
                : "1px solid rgba(255,255,255,0.06)",
              borderRadius: 10,
              padding: "12px 16px",
              color: flagged.has(currentQ) ? "#fbbf24" : "rgba(255,255,255,0.4)",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            🚩 {flagged.has(currentQ) ? "Flagged" : "Flag"}
          </button>
          <button
            aria-label="Next question"
            onClick={() => setCurrentQ(Math.min(questions.length - 1, currentQ + 1))}
            disabled={currentQ === questions.length - 1}
            style={{
              background:
                currentQ === questions.length - 1
                  ? "rgba(255,255,255,0.04)"
                  : "linear-gradient(135deg, #3182ce, #2563eb)",
              border:
                currentQ === questions.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none",
              borderRadius: 10,
              padding: "12px 20px",
              color: currentQ === questions.length - 1 ? "rgba(255,255,255,0.15)" : "#fff",
              fontSize: 14,
              fontWeight: 600,
              cursor: currentQ === questions.length - 1 ? "not-allowed" : "pointer",
            }}
          >
            Next →
          </button>
        </div>
      </div>
      {globalStyles}
    </div>
  );
}
