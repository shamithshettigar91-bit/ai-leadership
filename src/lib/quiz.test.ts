import { describe, expect, it } from 'vitest';
import { displayedCorrectIndex, getQuestion, idsWhere, QUESTIONS } from './questionBank';
import { buildSession, DEFAULT_MARKING, gradeSession, isCorrect, isExpired, navStatus, recordAnswer, remainingSeconds, stratifiedByModule } from './quiz';
import { LETTERS, type QuizConfig } from '../types';

const cfg = (over: Partial<QuizConfig> = {}): QuizConfig => ({
  kind: 'module', title: 't', mode: 'practice', questionIds: idsWhere({ modules: ['Module 1'] }),
  shuffleQuestions: true, shuffleOptions: true, marking: DEFAULT_MARKING, ...over,
});
const wrongLetter = (qid: number) => LETTERS.find((L) => L !== getQuestion(qid).correctOption)!;

describe('module-wise selection', () => {
  it('builds a 40-question Module 3 quiz containing only Module 3 questions, no duplicates', () => {
    const s = buildSession(cfg({ questionIds: idsWhere({ modules: ['Module 3'] }) }));
    expect(s.items).toHaveLength(40);
    expect(new Set(s.items.map((i) => i.qid)).size).toBe(40);
    expect(s.items.every((i) => getQuestion(i.qid).module === 'Module 3')).toBe(true);
  });
  it('drops duplicate ids passed in', () => {
    const s = buildSession(cfg({ questionIds: [1, 1, 2, 2, 3] }));
    expect(s.items.map((i) => i.qid).sort()).toEqual([1, 2, 3]);
  });
});

describe('full question bank practice', () => {
  it('contains all 320 questions exactly once, from all 8 modules, and is shuffled', () => {
    const s = buildSession(cfg({ kind: 'full', questionIds: QUESTIONS.map((q) => q.id) }));
    const ids = s.items.map((i) => i.qid);
    expect(ids).toHaveLength(320);
    expect(new Set(ids).size).toBe(320);
    expect(new Set(ids.map((id) => getQuestion(id).module)).size).toBe(8);
    expect(ids).not.toEqual([...ids].sort((a, b) => a - b)); // P(sorted) ≈ 1/320!
  });
  it('keeps source order when question shuffling is off', () => {
    const s = buildSession(cfg({ shuffleQuestions: false, questionIds: [5, 3, 9] }));
    expect(s.items.map((i) => i.qid)).toEqual([3, 5, 9]);
  });
});

describe('shuffled options', () => {
  it('every option order is a permutation of A–D and the displayed correct option always carries the correct text', () => {
    for (let round = 0; round < 25; round++) {
      const s = buildSession(cfg({ questionIds: QUESTIONS.map((q) => q.id) }));
      for (const it of s.items) {
        const q = getQuestion(it.qid);
        expect([...it.optionOrder].sort()).toEqual(LETTERS);
        const idx = displayedCorrectIndex(q, it.optionOrder);
        expect(q.options[it.optionOrder[idx]]).toBe(q.correctAnswer);
        expect(isCorrect(q.id, it.optionOrder[idx])).toBe(true);
      }
    }
  });
  it('actually varies the correct displayed position', () => {
    const positions = new Set<number>();
    for (let i = 0; i < 40; i++) {
      const it = buildSession(cfg({ questionIds: [1] })).items[0];
      positions.add(displayedCorrectIndex(getQuestion(1), it.optionOrder));
    }
    expect(positions.size).toBeGreaterThan(1);
  });
});

describe('scoring and unanswered questions', () => {
  it('counts correct / incorrect / unanswered in exam mode', () => {
    const s = buildSession(cfg({ mode: 'exam', durationMin: 10, questionIds: [1, 2, 3, 4, 5] }));
    s.answers[1] = getQuestion(1).correctOption;
    s.answers[2] = getQuestion(2).correctOption;
    s.answers[3] = wrongLetter(3);
    const r = gradeSession(s);
    expect([r.total, r.correct, r.incorrect, r.unanswered, r.attempted]).toEqual([5, 2, 1, 2, 3]);
    expect(r.score).toBe(2);
    expect(r.maxScore).toBe(5);
    expect(r.accuracy).toBeCloseTo(66.7, 1);
    expect(r.percentage).toBe(40);
  });
  it('applies negative marking when configured', () => {
    const s = buildSession(cfg({ mode: 'exam', questionIds: [1, 2, 3], marking: { correct: 1, incorrect: -0.25, unanswered: 0 } }));
    s.answers[1] = getQuestion(1).correctOption;
    s.answers[2] = wrongLetter(2);
    expect(gradeSession(s).score).toBe(0.75);
  });
  it('an empty exam scores 0 with everything unanswered', () => {
    const r = gradeSession(buildSession(cfg({ mode: 'exam', questionIds: [1, 2] })));
    expect([r.score, r.unanswered, r.accuracy]).toEqual([0, 2, 0]);
  });
  it('in practice mode a selected-but-not-submitted answer counts as unanswered', () => {
    const s = buildSession(cfg({ questionIds: [1, 2] }));
    s.answers[1] = getQuestion(1).correctOption; // not checked
    s.answers[2] = getQuestion(2).correctOption; s.checked[2] = true;
    const r = gradeSession(s);
    expect([r.correct, r.unanswered]).toEqual([1, 1]);
  });
});

describe('exam timer', () => {
  it('reports remaining time and expiry from an absolute deadline', () => {
    const t0 = 1_000_000;
    const s = buildSession(cfg({ mode: 'exam', durationMin: 2, questionIds: [1] }), t0);
    expect(remainingSeconds(s, t0)).toBe(120);
    expect(isExpired(s, t0 + 119_000)).toBe(false);
    expect(isExpired(s, t0 + 120_000)).toBe(true);
    expect(remainingSeconds(s, t0 + 999_999)).toBe(0);
    const r = gradeSession(s, t0 + 500_000, true);
    expect(r.autoSubmitted).toBe(true);
    expect(r.durationSec).toBe(120); // capped at the deadline
  });
  it('practice mode has no timer', () => {
    const s = buildSession(cfg());
    expect(s.endsAt).toBeUndefined();
    expect(isExpired(s)).toBe(false);
  });
});

describe('wrong-answer notebook', () => {
  it('adds wrong answers, counts repeats, and marks corrected on a later right answer', () => {
    let st = {}, nb = {};
    ({ stats: st, notebook: nb } = recordAnswer(st, nb, 7, wrongLetter(7), 1));
    ({ stats: st, notebook: nb } = recordAnswer(st, nb, 7, wrongLetter(7), 2));
    expect((nb as any)[7].timesWrong).toBe(2);
    expect((nb as any)[7].corrected).toBe(false);
    ({ stats: st, notebook: nb } = recordAnswer(st, nb, 7, getQuestion(7).correctOption, 3));
    expect((nb as any)[7].corrected).toBe(true);
    expect((nb as any)[7].history.map((h: any) => h.correct)).toEqual([false, false, true]);
    expect((st as any)[7]).toMatchObject({ attempts: 3, correct: 1, incorrect: 2, lastCorrect: true });
    // A new mistake re-opens it
    ({ notebook: nb } = recordAnswer(st, nb, 7, wrongLetter(7), 4));
    expect((nb as any)[7]).toMatchObject({ corrected: false, timesWrong: 3 });
  });
  it('a correct first answer never creates a notebook entry', () => {
    const { notebook } = recordAnswer({}, {}, 9, getQuestion(9).correctOption, 1);
    expect(notebook[9]).toBeUndefined();
  });
  it('auto-remove option deletes corrected entries', () => {
    let { stats, notebook } = recordAnswer({}, {}, 9, wrongLetter(9), 1);
    ({ notebook } = recordAnswer(stats, notebook, 9, getQuestion(9).correctOption, 2, true));
    expect(notebook[9]).toBeUndefined();
  });
});

describe('navigation status and mock sampling', () => {
  it('tracks not-visited / not-answered / answered / marked', () => {
    const s = buildSession(cfg({ mode: 'exam', shuffleQuestions: false, questionIds: [1, 2, 3] }));
    s.visited[2] = true;
    s.answers[1] = 'A';
    s.marked[3] = true;
    expect(navStatus(s, 1)).toBe('answered');
    expect(navStatus(s, 2)).toBe('not-answered');
    expect(navStatus(s, 3)).toBe('marked');
    s.marked[1] = true;
    expect(navStatus(s, 1)).toBe('answered-marked');
  });
  it('mock test draws an equal number from each module without duplicates', () => {
    const ids = stratifiedByModule(80);
    expect(new Set(ids).size).toBe(80);
    const per = ids.reduce<Record<string, number>>((m, id) => ((m[getQuestion(id).module] = (m[getQuestion(id).module] ?? 0) + 1), m), {});
    expect(Object.values(per)).toEqual(Array(8).fill(10));
    expect(stratifiedByModule(1000)).toHaveLength(320);
  });
});
