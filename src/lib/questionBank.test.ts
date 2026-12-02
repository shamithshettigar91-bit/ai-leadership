import { describe, expect, it } from 'vitest';
import raw from '../data/questionBank.json';
import report from '../data/validationReport.json';
import { BANK_VALIDATION, filterQuestions, idsWhere, MODULES, QUESTIONS, validateQuestion } from './questionBank';
import { LETTERS, type Question } from '../types';

describe('question bank import', () => {
  it('loads exactly 320 questions, all passing validation', () => {
    expect(raw).toHaveLength(320);
    expect(QUESTIONS).toHaveLength(320);
    expect(BANK_VALIDATION.ok).toBe(true);
    expect(BANK_VALIDATION.errors).toEqual([]);
    expect(report.valid).toBe(true);
  });

  it('uses unique SL ids 1–320', () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(320);
    expect(Math.min(...ids)).toBe(1);
    expect(Math.max(...ids)).toBe(320);
  });

  it('has 40 questions in each of the 8 modules', () => {
    for (const m of MODULES) expect(filterQuestions({ modules: [m] })).toHaveLength(40);
  });

  it('has 80 questions in each Course Outcome', () => {
    for (const c of ['CO1', 'CO2', 'CO3', 'CO4']) expect(filterQuestions({ courseOutcomes: [c] })).toHaveLength(80);
  });

  it("has 77 L1 and 243 L2 questions", () => {
    expect(filterQuestions({ bloomsLevels: ['L1'] })).toHaveLength(77);
    expect(filterQuestions({ bloomsLevels: ['L2'] })).toHaveLength(243);
  });

  it('every question has four non-empty options and a letter that matches the answer text', () => {
    for (const q of QUESTIONS) {
      for (const L of LETTERS) expect(q.options[L].trim().length).toBeGreaterThan(0);
      expect(LETTERS).toContain(q.correctOption);
      expect(q.options[q.correctOption]).toBe(q.correctAnswer);
    }
  });

  it('combined filters intersect correctly', () => {
    const r = filterQuestions({ modules: ['Module 1', 'Module 2'], bloomsLevels: ['L1'] });
    expect(r.every((q) => ['Module 1', 'Module 2'].includes(q.module) && q.bloomsLevel === 'L1')).toBe(true);
    expect(idsWhere({})).toHaveLength(320);
  });

  it('rejects a question whose letter does not match its answer text', () => {
    const bad: Question = { ...QUESTIONS[0], correctOption: QUESTIONS[0].correctOption === 'A' ? 'B' : 'A' };
    expect(validateQuestion(bad).length).toBeGreaterThan(0);
  });
});
