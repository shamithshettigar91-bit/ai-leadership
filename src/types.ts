export type OptionLetter = 'A' | 'B' | 'C' | 'D';
export const LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

/** One question exactly as imported from the Excel workbook. */
export interface Question {
  id: number; // SL column — permanent ID
  subjectCode: string;
  question: string;
  options: Record<OptionLetter, string>;
  correctAnswer: string; // full answer text from the workbook
  correctOption: OptionLetter; // original letter, validated against correctAnswer
  module: string; // "Module 1" … "Module 8"
  courseOutcome: string; // "CO1" … "CO4"
  bloomsLevel: string; // "L1" | "L2"
  /** Optional, never present in the workbook. If added later it must be labelled AI-generated. */
  explanation?: { text: string; source: 'ai-generated'; reviewed: boolean };
}

export type QuizMode = 'practice' | 'exam';
export type QuizKind = 'module' | 'co' | 'bloom' | 'mixed' | 'full' | 'mock' | 'notebook' | 'retry';

export interface MarkingScheme {
  correct: number;
  incorrect: number; // 0 or a negative number when negative marking is on
  unanswered: number;
}

export interface QuizConfig {
  kind: QuizKind;
  title: string;
  subtitle?: string;
  mode: QuizMode;
  questionIds: number[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  durationMin?: number; // exam mode only
  marking: MarkingScheme;
}

/** A question as placed in one attempt: its display order of original option letters. */
export interface QuizItem {
  qid: number;
  optionOrder: OptionLetter[]; // optionOrder[0] is shown as "A", etc.
}

export interface QuizSession {
  id: string;
  config: QuizConfig;
  items: QuizItem[];
  /** Selected answers stored as ORIGINAL option letters, keyed by question id. */
  answers: Record<number, OptionLetter | undefined>;
  /** Practice mode: questions whose answer has been submitted (locked). */
  checked: Record<number, boolean>;
  marked: Record<number, boolean>;
  visited: Record<number, boolean>;
  current: number;
  startedAt: number;
  endsAt?: number; // exam mode deadline (epoch ms)
}

export interface ResultItem {
  qid: number;
  optionOrder: OptionLetter[];
  selected: OptionLetter | null; // original letter
  correct: boolean;
  marked: boolean;
}

export interface QuizResult {
  id: string;
  config: QuizConfig;
  startedAt: number;
  finishedAt: number;
  durationSec: number;
  autoSubmitted: boolean;
  items: ResultItem[];
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  score: number;
  maxScore: number;
  accuracy: number; // correct / attempted, 0–100
  percentage: number; // score / maxScore, 0–100
}

export interface QuestionStat {
  attempts: number;
  correct: number;
  incorrect: number;
  lastSelected: OptionLetter | null;
  lastCorrect: boolean;
  lastAt: number;
}

export interface NotebookEntry {
  qid: number;
  timesWrong: number;
  lastWrongAnswer: OptionLetter; // original letter
  firstWrongAt: number;
  lastWrongAt: number;
  corrected: boolean; // answered correctly after the last mistake
  correctedAt?: number;
  history: { at: number; selected: OptionLetter | null; correct: boolean }[];
}

export interface Preferences {
  defaultMode: QuizMode;
  examMinutesPerQuestion: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  marking: MarkingScheme;
  autoRemoveCorrected: boolean;
}
