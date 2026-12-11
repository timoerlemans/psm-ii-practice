# PSM II Question Authoring

Use this guide when adding or rewriting questions in `public/questions.json`.

## Official Alignment

The simulator follows the current Scrum.org PSM II assessment structure:

- 30 questions per attempt
- 90 minute timebox
- 85% passing score
- Question formats: multiple choice, multiple answer, and true/false
- Some multiple-answer questions can award partial credit

Use official Scrum.org pages as the primary source for exam shape and competency coverage. Public practice exams can help identify common coverage areas, but do not copy their wording, options, explanations, or answer sets.

## Categories and Tags

`category` must be one of the official Professional Scrum Competencies:

- Understanding and Applying the Scrum Framework
- Developing People and Teams
- Managing Products with Agility
- Developing and Delivering Products Professionally
- Evolving the Agile Organization

Use `tags` for more precise coverage, for example:

- Evidence-Based Management
- Facilitation
- Coaching
- Sprint Review
- Definition of Done
- Continuous Integration
- Organizational Design and Culture

Evidence-Based Management is a tag, not a top-level category. It usually belongs under `Evolving the Agile Organization`, though questions about value decisions can also touch `Managing Products with Agility`.

## Schema

Each question uses this shape:

```json
{
  "id": 42,
  "category": "Developing People and Teams",
  "question": "Scenario-based prompt...",
  "type": "single",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correct": [1],
  "explanation": "Explain why the correct answer is best and why tempting alternatives are weaker.",
  "tags": ["Coaching", "Self-Managing Teams"]
}
```

Rules:

- `correct` uses 0-based indexes into `options`.
- `type: "single"` must have exactly one correct answer.
- `type: "multiple"` must include `selectCount` matching the number of correct answers.
- True/false questions use `type: "single"` with exactly `"True"` and `"False"` options.
- `scoring` defaults to `"exact"`; use `"partial"` only for multiple-answer questions where partial credit is intentional.

## Writing Style

Prefer PSM II-style judgment questions over recall questions:

- Start with a realistic organizational, product, or team situation.
- Ask for the best next action, most likely cause, or most helpful Scrum Master stance.
- Include distractors that are plausible but reveal command-and-control thinking, output-over-outcome thinking, role confusion, or loss of empiricism.
- Keep option lengths balanced: the correct answer must not routinely be the longest or most nuanced-sounding option. Give the best wrong option an equally reasonable rationale. The validator warns when the correct answer is the uniquely longest option in more than 35% of single-answer questions.
- Avoid "all of the above", "none of the above", and absolute-word giveaways ("always", "never") that only appear in wrong options.
- Answer positions do not matter: the app shuffles options per attempt (except true/false).
- Prefer application over recall: frame even knowledge checks as a situation the Scrum Master faces. The official PSM II pages say the assessment "relies heavily on your own experience using Scrum", and candidates report long, scenario-based questions with close distractors.
- Use Scrum Guide 2020 terminology ("Developers", "self-managing"); outdated terms may appear only in deliberately wrong options.
- Keep explanations grounded in Scrum accountabilities, empiricism, self-management, transparency, and product value.

Run `npm run validate:questions` after every data edit. Run `npm run check` before publishing changes.
