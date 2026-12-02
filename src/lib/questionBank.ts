import raw from '../data/questionBank.json';
import report from '../data/validationReport.json';
import { LETTERS, type OptionLetter, type Question } from '../types';

/**
 * Question bank loader. The JSON is generated from the Excel workbook by
 * scripts/import-question-bank.mjs and re-validated here at start-up, so a
 * question with a broken answer key can never reach a student.
 */
export interface BankValidation {
  ok: boolean;
  errors: string[];
}

export function validateQuestion(q: Question): string[] {
  const e: string[] = [];
  if (!Number.isInteger(q.id)) e.push(`invalid id ${q.id}`);
  if (!q.question?.trim()) e.push(`Q${q.id}: empty question`);
  for (const L of LETTERS) if (!q.options?.[L]?.trim()) e.push(`Q${q.id}: option ${L} empty`);
  const matches = LETTERS.filter((L) => q.options[L].trim() === q.correctAnswer.trim());
  if (matches.length !== 1) e.push(`Q${q.id}: answer text matches ${matches.length} options`);
  else if (matches[0] !== q.correctOption) e.push(`Q${q.id}: answer letter ${q.correctOption} ≠ text match ${matches[0]}`);
  if (!/^Module [1-8]$/.test(q.module)) e.push(`Q${q.id}: bad module`);
  if (!/^CO[1-4]$/.test(q.courseOutcome)) e.push(`Q${q.id}: bad CO`);
  if (!/^L[12]$/.test(q.bloomsLevel)) e.push(`Q${q.id}: bad Bloom's level`);
  return e;
}

const all = raw as Question[];
const errorsById = new Map(all.map((q) => [q.id, validateQuestion(q)]));

/** Only validated questions are made available for practice. */
export const QUESTIONS: Question[] = all.filter((q) => errorsById.get(q.id)!.length === 0);
export const BANK_VALIDATION: BankValidation = {
  ok: QUESTIONS.length === all.length && all.length === 320,
  errors: [...errorsById.values()].flat(),
};
export const IMPORT_REPORT = report;

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
export const getQuestion = (id: number): Question => {
  const q = QUESTION_BY_ID.get(id);
  if (!q) throw new Error(`Question ${id} not found`);
  return q;
};

export const MODULES = Array.from({ length: 8 }, (_, i) => `Module ${i + 1}`);
export const COURSE_OUTCOMES = ['CO1', 'CO2', 'CO3', 'CO4'];
export const BLOOMS_LEVELS = ['L1', 'L2'];
export const SUBJECT_CODE = QUESTIONS[0]?.subjectCode ?? '';

export const BLOOM_LABEL: Record<string, string> = { L1: 'L1 · Remember', L2: 'L2 · Understand' };

export interface QuestionFilter {
  modules?: string[];
  courseOutcomes?: string[];
  bloomsLevels?: string[];
}

export function filterQuestions(f: QuestionFilter, bank: Question[] = QUESTIONS): Question[] {
  return bank.filter(
    (q) =>
      (!f.modules?.length || f.modules.includes(q.module)) &&
      (!f.courseOutcomes?.length || f.courseOutcomes.includes(q.courseOutcome)) &&
      (!f.bloomsLevels?.length || f.bloomsLevels.includes(q.bloomsLevel)),
  );
}

export const idsWhere = (f: QuestionFilter) => filterQuestions(f).map((q) => q.id);

/** Correct option as displayed, computed from the correct-answer TEXT (not the original letter). */
export function displayedCorrectIndex(q: Question, optionOrder: OptionLetter[]): number {
  return optionOrder.findIndex((L) => q.options[L].trim() === q.correctAnswer.trim());
}
