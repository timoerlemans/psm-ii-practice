# Changelog

## [Unreleased]

- Migrated the app from browser-transpiled JavaScript/JSX to Vite + TypeScript (`src/PSMExam.tsx`, `src/main.tsx`)
- Added GitHub Pages Actions deployment that builds and publishes `dist`
- Moved PSM-II questions to `public/questions.json` (30 randomly selected per exam)
- Rewrote and expanded the question bank to 100 original scenario questions across all five competencies: Scrum Guide 2020 terminology, harder plausible distractors, balanced option lengths, about 25% multiple-answer questions (19 with partial credit) and 6 true/false questions; added coverage of EBM, Nexus, Kanban flow, conflict levels and Scrum Master stances
- Answer options are shuffled per exam attempt (`src/shuffle.ts`) so answer position gives nothing away
- Question validator warns about length bias (correct answer usually the longest option)
- Aligned exam setup to the current Scrum.org PSM II format: 30 questions, 90 minutes, 85% passing score, official Professional Scrum Competencies, multiple-answer support, true/false representation, and partial-credit metadata
- Retagged the existing question bank to the official competency taxonomy and added subtopic tags for coverage auditing
- Added question schema validation via `npm run validate:questions`, including categories, tags, scoring metadata, true/false shape, and audit summaries
- Extracted exam scoring into `src/scoring.ts` (`scoreExam`) with a Vitest suite; `npm run check` now runs the tests
- Review shows a three-way outcome per question (correct / partial / wrong) with partial points; the "Wrong" filter includes partially correct questions
- Added `GLOSSARY.md` with the project's domain language
- Security hardened `index.html`: removed CDN/Babel runtime transforms and tightened CSP

## Bug Fixes

- Fixed pass check using a rounded percentage: scores from 84.95% to 84.99% were reported as passed
- Fixed partially credited answers being labelled and filtered as fully wrong
- Fixed per-competency colours using a hard-coded 85 instead of the pass threshold

- Fixed state persistence triggering on every timer tick (#4)
- Fixed timer race condition on auto-submit (#5)
- Fixed restored state not validated (#25)
- Replaced direct DOM mutation with CSS hover (#3)
- Moved global styles to render in all phases (#11, #12)
- Added console.warn to storage error handlers (#2)
- Added ARIA attributes for accessibility (#6)
- Added Prettier with config

## Initial State

- PSM-II practice exam with 41 questions across the official Professional Scrum Competencies
- 90-minute timed exam with 85% pass threshold
- Question flagging, navigation overview, and state persistence
- Review screen with per-competency scoring, point totals, answer filtering, and explanations
