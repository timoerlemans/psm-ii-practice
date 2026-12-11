# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

PSM-II (Professional Scrum Master II) practice exam simulator. Scenario-based questions aligned to the official Scrum.org PSM II assessment structure and Professional Scrum Competencies. Vite + TypeScript React app with questions loaded from `public/questions.json`. Deployable to GitHub Pages via the `dist` build output.

## Architecture

- **`src/PSMExam.tsx`** — Main React component (default export `PSMExam`)
- **`src/main.tsx`** — Vite browser entry point; renders React and polyfills `window.storage` with localStorage for standalone use
- **`src/types.ts`** — Shared TypeScript domain types for questions, answers, phases, and saved state
- **`src/scoring.ts`** — Exam scoring module: `scoreExam(questions, answers) → ExamResult` owns answer normalization, exact vs partial credit, per-question outcome (`correct`/`partial`/`wrong`), the pass threshold, and the per-competency breakdown. Tested in `src/scoring.test.ts` (Vitest)
- **`public/questions.json`** — Question pool (100 original questions, about 25% multiple-answer), loaded at runtime via fetch
- **`index.html`** — Vite HTML entry point with CSP and root fallback markup
- **`scripts/validate-questions.ts`** — TypeScript question schema validator run through `tsx`

### Component Structure

- **`PSMExam`** — Root component managing exam lifecycle via `phase` state: `loading` → `start` → `exam` → `review`
- **`StartScreen`** — Landing page with exam info
- **`QuestionCard`** — Renders a single question with single-select (radio) or multi-select (checkbox) options
- **`ReviewScreen`** — Post-exam results with filtering (all/wrong/correct/flagged), per-category score breakdown, expandable explanations, and a "Copy results as Markdown" button (`src/resultsMarkdown.ts`, tested in `src/resultsMarkdown.test.ts`)

### Key Design Decisions

- **Questions loaded from `public/questions.json`** at runtime via `loadQuestions()`. Pool is cached after first load. Each exam randomly selects `EXAM_SIZE` questions from the full pool via Fisher-Yates shuffle, and `shuffleOptions` (`src/shuffle.ts`) shuffles each question's answer options and remaps `correct` so answer position carries no signal (true/false keeps its fixed order). The shuffled questions are stored in the saved state, so a resumed attempt keeps the same order. The app fetches through `import.meta.env.BASE_URL` so GitHub Pages repository-path deployments work.
- **State persistence** uses `window.storage` (host-provided API, not localStorage) via `saveState`/`loadState`/`clearState` at key `"psm-exam-state"`. State is saved on question/answer changes plus every 30 seconds (not every timer tick)
- **All styling is inline** — no CSS files, no CSS-in-JS library. Uses the DM Sans font, self-hosted via `@fontsource/dm-sans` (imported in `src/main.tsx`; no external font requests). The CSP in `index.html` allows `ws:` only on the dev server, injected by the `cspConnectSrc` plugin in `vite.config.ts`
- **Exam config**: 90-minute timer (`TOTAL_TIME`), 85% pass threshold (`PASS_PERCENTAGE` in `src/scoring.ts`, compared against the exact score — display values are rounded down so a failing score never shows as 85%), `EXAM_SIZE` questions per attempt (30, matching the current Scrum.org PSM II assessment page)
- **Scoring**: exact-match scoring by default. Multi-select questions can set `scoring: "partial"` to award credit for each selected correct answer. Review totals use points rather than raw question counts. Flags never affect scoring. The review "Wrong" filter shows every question that is not fully correct (partial + wrong).

### Question Schema (`public/questions.json`)

Each question object: `id`, `category`, `question`, `type` ("single"/"multiple"), `options` (string[]), `correct` (0-based index array), `explanation`, optional `tags` (string[]), and optional `scoring` ("exact"/"partial"). Multi-select questions also have `selectCount`.

Categories use the official Professional Scrum Competencies: Understanding and Applying the Scrum Framework; Developing People and Teams; Managing Products with Agility; Developing and Delivering Products Professionally; Evolving the Agile Organization. Use `tags` for subtopics such as Evidence-Based Management, Facilitation, Sprint Review, or Continuous Integration.

## Commands

- `npm run dev` — start the Vite development server
- `npm run build` — typecheck and build production assets to `dist`
- `npm run preview` — preview the production build locally
- `npm run typecheck` — run TypeScript without emitting files
- `npm run format` — format all files with Prettier
- `npm run format:check` — check formatting without writing
- `npm run test` — run the Vitest suite once
- `npm run validate:questions` — validate `public/questions.json` schema, answer indices, categories, ids, tags, scoring metadata, true/false shape, and audit summaries
- `npm run check` — run formatting checks, typecheck, question validation, tests, and production build

## Development Notes

- Domain vocabulary lives in `GLOSSARY.md`; use its terms (Exam attempt, Answer, Flag, Outcome, Score, Pass threshold, Competency)
- When adding questions, add them to `public/questions.json` following the existing schema. The `correct` array uses 0-based indices into `options`
- Multi-select questions must include `selectCount` to indicate how many answers the user should choose
- Represent true/false questions as `type: "single"` with exactly `"True"` and `"False"` options
- Do not copy public practice exam questions; write original scenarios based on official Scrum.org guidance and use public exams only as coverage signals
- Run `npm run validate:questions` after editing `public/questions.json`. It warns when the correct answer is the uniquely longest option in more than 35% of single-answer questions; keep option lengths balanced
- PSM-II questions are scenario-based: describe a situation and ask for the BEST action the Scrum Master should take
- See `docs/question-authoring.md` for authoring guidance, official source links, and coverage rules
- GitHub Pages deployment uses `.github/workflows/pages.yml`, runs `npm run check`, and publishes `dist`. Configure Pages source to GitHub Actions.
