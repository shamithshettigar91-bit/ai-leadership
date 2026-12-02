# AI IN LEADERSHIP & GOVERNANCE — MCQ Practice and Assessment Portal

A complete MCQ practice and mock-exam web app built from the course question bank
`JAINUNIVERSITY_QB300.xlsx`, which holds 320 questions for subject code 26SWGAI04/26SWOAI04.

> Independent study tool. It is not an official university product and uses no institutional branding.

## Features

| Area | What it does |
|---|---|
| Dashboard | Shows bank size, attempted and remaining questions, correct and incorrect answers, accuracy, completed quizzes, last session, notebook count, recommendations and eight module cards with progress. |
| Module Practice | Practises one module (40 questions), or the full 320-question bank with no repeats. |
| Course Outcome Practice | Practises CO1–CO4 (80 each). Shows the count and module spread before you start. |
| Bloom's Level Practice | Practises L1 (77) or L2 (243). |
| Mixed Quiz | Sets 10/20/30/40/50 or a custom number of questions, with module, CO and Bloom filters and toggles for question and option shuffling. It only samples from the real bank. |
| Full Mock Test | Runs a timed exam that draws an equal number of questions from each module (40/80/160/320). |
| Practice Mode | Submit each answer to get instant green or red feedback, your answer and the correct answer. Mistakes go to the notebook. |
| Exam Mode | Runs a configurable countdown and gives no feedback during the test. Shows answered, unanswered and marked counts, asks for confirmation before submitting, and auto-submits at zero. The timer uses an absolute deadline, so it survives a refresh. |
| Quiz interface | Shows one question at a time with Previous, Next, Mark for review and Clear selection. A palette shows not visited, not answered, answered and marked questions. Answers are kept while you navigate. Keyboard: 1–4 or A–D to choose, ← → to move, Enter to submit. |
| Results | Shows score, accuracy, correct, incorrect and unanswered counts, time taken, a segmented split bar and per-module accuracy. Actions: review all, retry incorrect, retake with a new shuffle, back to the dashboard. |
| Review | Shows every question with all options, your answer, the correct answer, the outcome and its module, CO and Bloom tags. Filters by outcome. |
| Wrong Answer Notebook | Saves every wrong answer automatically, with the times it was missed, your last wrong answer, a correction history and a "Corrected" flag. You can filter by module, practise open items or all mistakes, remove entries manually and clear corrected ones. |
| Analytics | Shows overall, module, CO and Bloom accuracy as charts and tables, a score trend and quiz history. Recommendations are built from your recorded answers. |
| Settings & Data | Sets the default mode, exam minutes per question, shuffle defaults and marking scheme (negative marking can be enabled). Also has progress export, a confirmed reset and the validation report. |

## Setup

Requirements: Node.js 20 or newer, and npm.

```bash
npm install
npm run dev          # start the dev server at http://localhost:5173
npm test             # run 29 unit and integration tests (Vitest)
npm run build        # type-check and build for production into dist/
npm run preview      # serve the production build
```

`dist/` is a static site. It runs on any static host (GitHub Pages, Netlify, Vercel or an S3 bucket) with no server needed. It uses hash routes, so no rewrite rules are required.

## How the Excel question bank is loaded

1. The source workbook is stored at `data/JAINUNIVERSITY_QB300.xlsx`.
2. `npm run import-bank` runs `scripts/import-question-bank.mjs`, which uses the **xlsx** library to:
   - find the header row (row 1 of the sheet is a title banner)
   - map columns by header name (`SL`, `Subject Code`, `Questions`, `A`–`D`, `Correct Answer`, `Ans`, `Module`, `Course Outcome`, `Blooms Level`)
   - copy every question, option and answer text **verbatim**
   - derive the answer letter by finding the single option whose text equals `Correct Answer`, then cross-check it against the cached value of the workbook's `Ans` formula
   - run every count and integrity check, and exit with an error if any fail
   - write `src/data/questionBank.json` (the questions), `src/data/validationReport.json` and `VALIDATION_REPORT.md`
3. The app imports that JSON at build time. It is kept separate from the UI in `src/lib/questionBank.ts`, which **re-validates each question on start-up** and withholds any question whose key does not match its answer text.
4. In a quiz, options are shuffled per attempt. The correct displayed option is always computed from the correct-answer **text**, never from the original letter (`displayedCorrectIndex`, `isCorrect`).

If the workbook is edited, replace the file and run `npm run import-bank`, then `npm test`.

## Project structure

```
data/JAINUNIVERSITY_QB300.xlsx        source workbook
scripts/import-question-bank.mjs      Excel → JSON importer and validator
VALIDATION_REPORT.md                  generated import report
src/
  data/questionBank.json              320 questions (generated)
  data/validationReport.json          machine-readable report (generated)
  types.ts                            Question, QuizSession, QuizResult, NotebookEntry…
  lib/
    questionBank.ts                   loading, start-up validation, filters
    quiz.ts                           session building, shuffling, grading, timer, notebook logic
    analytics.ts                      module/CO/Bloom statistics and recommendations
    random.ts                         crypto-seeded Fisher–Yates shuffle
    storage.ts                        persistence adapter (localStorage now, swappable later)
    *.test.ts                         tests
  store/useStore.ts                   Zustand store (persisted) and quiz actions
  store/useStore.test.ts              practice/exam/retry/persistence tests
  components/                         layout, UI primitives, charts, launch guard
  pages/                              Dashboard, ModulePractice, CategoryPractice, MixedQuiz,
                                      MockTest, Quiz, Result, Review, Notebook, Analytics, Settings
```

## Stack

React 19 and TypeScript, Vite, Tailwind CSS 3, Lucide React, Zustand (with `persist`), Recharts and Vitest. The **xlsx** package is a dev dependency, used only by the import script.

## Saved progress and future cloud sync

All progress is saved in the browser under the localStorage key `ailg-mcq-progress`, with a versioned schema. This covers per-question stats, the notebook, quiz results and history, the in-progress quiz and preferences. The question bank is bundled code and is never stored there, so **Reset progress** cannot affect it.

To add accounts later, implement Zustand's `StateStorage` interface (`getItem`, `setItem` and `removeItem`, which may be async) against an API in `src/lib/storage.ts`. The persisted `ProgressSnapshot` is plain JSON, so neither the store nor the UI needs to change.

## Explanations

The workbook contains no explanations, so the app shows none. The correct answer always comes from the workbook key. The `Question` type has an optional `explanation` field (`source: 'ai-generated'`, `reviewed: boolean`). If one is added, the UI labels it "AI-generated explanation" and shows whether it has been reviewed. Questions, options and keys are never changed to fit an explanation.

## Test coverage

`npm test` covers the following:

- Bank integrity: 320 questions, 40 per module, 80 per CO, 77 L1 and 243 L2, four options per question, and every key matching its text.
- Module-wise selection and duplicate removal.
- The full 320-question bank: one copy of each question, all modules present, and a real shuffle.
- Option shuffling, checked across 25 × 320 permutations: the correct text is always kept and its displayed position varies.
- Scoring, including unanswered questions and negative marking, and practice answers that were selected but never submitted.
- The exam timer: expiry, automatic submission and time capped at the deadline.
- The notebook: adding entries, counting repeats, correction, reopening and auto-removal.
- Navigation palette states and module-balanced mock sampling.
- The store end to end: the practice flow, exam answers recorded only on submit, retrying incorrect answers, persistence across reloads, resuming an unfinished quiz, and a reset that leaves the bank intact.

These were also checked in a headless browser on desktop and mobile: practice feedback, results, review, an exam with a page refresh mid-test that kept its answers, and timer auto-submit.
