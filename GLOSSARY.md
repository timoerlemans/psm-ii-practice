# PSM-II Practice

A practice simulator for the Scrum.org Professional Scrum Master II assessment: a learner takes a timed Exam attempt and reviews how they did.

## Language

### Questions

**Question pool**:
The full set of original questions an Exam attempt draws from.
_Avoid_: question bank, database

**Question**:
A scenario with options, one or more correct options, and an explanation.

**Competency**:
One of the five official Professional Scrum Competencies a Question belongs to.
_Avoid_: category (in prose), domain, topic

**Partial credit**:
A scoring rule for some multiple-answer Questions where each correct option chosen earns a share of the point.

### Taking an exam

**Exam attempt**:
One timed sitting of randomly drawn Questions, from start until submission or time-out.
_Avoid_: session, test, run

**Answer**:
The options the learner selected for one Question; choosing nothing means there is no Answer.

**Flag**:
A learner's personal reminder to revisit a Question; it never affects the Score.
_Avoid_: bookmark, mark

### Results

**Score**:
The points earned in an Exam attempt; each Question is worth one point.
_Avoid_: grade, mark

**Outcome**:
How one Answer was judged: correct (full point), partial (some Partial credit) or wrong (no points).
_Avoid_: isCorrect, result

**Pass threshold**:
The minimum share of the maximum Score needed to pass, 85%, judged on the exact value rather than a rounded one.
_Avoid_: pass mark, cut-off
