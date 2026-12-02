import { beforeAll, describe, expect, it, vi } from 'vitest';

// Minimal localStorage so the persisted store can run under Node.
const mem = new Map<string, string>();
beforeAll(() => {
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
});

const load = async () => {
  vi.resetModules();
  const mod = await import('./useStore');
  await mod.useStore.persist.rehydrate();
  return mod;
};

describe('store: practice flow, exam submission, retry and persistence', () => {
  it('practice: wrong answer goes to notebook immediately; answers survive navigation', async () => {
    const { useStore, makeConfig } = await load();
    const { getQuestion } = await import('../lib/questionBank');
    const st = useStore.getState();
    st.startQuiz(makeConfig({ kind: 'module', title: 'M1', questionIds: [1, 2, 3], mode: 'practice' }, st.prefs));
    const a = useStore.getState().active!;
    const q0 = a.items[0].qid;
    const wrong = (['A', 'B', 'C', 'D'] as const).find((L) => L !== getQuestion(q0).correctOption)!;
    useStore.getState().select(wrong);
    useStore.getState().goTo(1);
    useStore.getState().goTo(0);
    expect(useStore.getState().active!.answers[q0]).toBe(wrong); // saved across navigation
    useStore.getState().checkAnswer();
    expect(useStore.getState().notebook[q0]).toBeDefined();
    useStore.getState().select(getQuestion(q0).correctOption); // locked after submission
    expect(useStore.getState().active!.answers[q0]).toBe(wrong);
    const r = useStore.getState().finishQuiz()!;
    expect(r.incorrect).toBe(1);
    expect(r.unanswered).toBe(2);
    expect(useStore.getState().active).toBeNull();
  });

  it('exam: answers are recorded only on submission; retry-incorrect builds from wrong ids', async () => {
    const { useStore, makeConfig } = await load();
    useStore.getState().resetProgress();
    const { getQuestion } = await import('../lib/questionBank');
    const st = useStore.getState();
    st.startQuiz(makeConfig({ kind: 'mock', title: 'Mock', questionIds: [10, 11, 12, 13], mode: 'exam', durationMin: 5 }, st.prefs));
    const items = useStore.getState().active!.items;
    useStore.getState().goTo(0); useStore.getState().select(getQuestion(items[0].qid).correctOption);
    useStore.getState().goTo(1); useStore.getState().select((['A', 'B', 'C', 'D'] as const).find((L) => L !== getQuestion(items[1].qid).correctOption)!);
    expect(Object.keys(useStore.getState().stats)).toHaveLength(0);
    expect(Object.keys(useStore.getState().notebook)).toHaveLength(0);
    const r = useStore.getState().finishQuiz()!;
    expect([r.correct, r.incorrect, r.unanswered]).toEqual([1, 1, 2]);
    expect(Object.keys(useStore.getState().stats)).toHaveLength(2);
    expect(Object.keys(useStore.getState().notebook).map(Number)).toEqual([items[1].qid]);

    const wrongIds = r.items.filter((i) => i.selected && !i.correct).map((i) => i.qid);
    useStore.getState().startQuiz({ ...r.config, kind: 'retry', title: 'Retry', questionIds: wrongIds });
    expect(useStore.getState().active!.items.map((i) => i.qid)).toEqual(wrongIds);
  });

  it('progress persists across a reload; reset clears progress but not the question bank', async () => {
    let { useStore } = await load();
    const before = useStore.getState();
    expect(before.results.length).toBeGreaterThan(0);
    const raw = mem.get('ailg-mcq-progress');
    expect(raw).toBeTruthy();
    ({ useStore } = await load()); // simulate refresh
    expect(useStore.getState().results.length).toBe(before.results.length);
    expect(Object.keys(useStore.getState().notebook)).toEqual(Object.keys(before.notebook));
    useStore.getState().resetProgress();
    expect(useStore.getState().results).toHaveLength(0);
    const { QUESTIONS } = await import('../lib/questionBank');
    expect(QUESTIONS).toHaveLength(320);
  });

  it('an in-progress quiz survives a reload', async () => {
    const first = await load();
    first.useStore.getState().startQuiz(first.makeConfig({ kind: 'module', title: 'Resume me', questionIds: [20, 21], mode: 'exam', durationMin: 3 }, first.useStore.getState().prefs));
    first.useStore.getState().select('B');
    const { useStore } = await load();
    const a = useStore.getState().active!;
    expect(a.config.title).toBe('Resume me');
    expect(a.answers[a.items[0].qid]).toBe('B');
    expect(a.endsAt).toBeGreaterThan(Date.now());
  });
});
