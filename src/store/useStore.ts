import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSession, DEFAULT_MARKING, gradeSession, isExpired, recordAnswer } from '../lib/quiz';
import { progressStorage, SCHEMA_VERSION, STORAGE_KEY } from '../lib/storage';
import type { NotebookEntry, OptionLetter, Preferences, QuestionStat, QuizConfig, QuizResult, QuizSession } from '../types';

const MAX_RESULTS = 150;

export const DEFAULT_PREFS: Preferences = {
  defaultMode: 'practice',
  examMinutesPerQuestion: 1,
  shuffleQuestions: true,
  shuffleOptions: true,
  marking: DEFAULT_MARKING,
  autoRemoveCorrected: false,
};

/** Everything that is persisted. Plain JSON so it can be synced to a server later. */
export interface ProgressSnapshot {
  prefs: Preferences;
  stats: Record<number, QuestionStat>;
  notebook: Record<number, NotebookEntry>;
  results: QuizResult[];
  active: QuizSession | null;
  lastActivityAt: number | null;
}

interface Actions {
  startQuiz: (config: QuizConfig) => QuizSession;
  select: (letter: OptionLetter) => void;
  clearSelection: () => void;
  toggleMark: () => void;
  goTo: (index: number) => void;
  checkAnswer: () => void;
  finishQuiz: (auto?: boolean) => QuizResult | null;
  abandonQuiz: () => void;
  removeFromNotebook: (qid: number) => void;
  removeCorrected: () => void;
  setPrefs: (p: Partial<Preferences>) => void;
  resetProgress: () => void;
}

export type StoreState = ProgressSnapshot & Actions;

const empty = (): ProgressSnapshot => ({ prefs: DEFAULT_PREFS, stats: {}, notebook: {}, results: [], active: null, lastActivityAt: null });

const patchActive = (s: StoreState, fn: (a: QuizSession) => Partial<QuizSession>): Partial<StoreState> =>
  s.active ? { active: { ...s.active, ...fn(s.active) } } : {};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...empty(),

      startQuiz: (config) => {
        const session = buildSession(config);
        set({ active: session, lastActivityAt: Date.now() });
        return session;
      },

      select: (letter) =>
        set((s) => {
          const a = s.active;
          if (!a) return {};
          const qid = a.items[a.current].qid;
          if (a.config.mode === 'practice' && a.checked[qid]) return {}; // locked after submit
          return { active: { ...a, answers: { ...a.answers, [qid]: letter } } };
        }),

      clearSelection: () =>
        set((s) => patchActive(s, (a) => {
          const qid = a.items[a.current].qid;
          if (a.config.mode === 'practice' && a.checked[qid]) return {};
          const answers = { ...a.answers };
          delete answers[qid];
          return { answers };
        })),

      toggleMark: () =>
        set((s) => patchActive(s, (a) => {
          const qid = a.items[a.current].qid;
          return { marked: { ...a.marked, [qid]: !a.marked[qid] } };
        })),

      goTo: (index) =>
        set((s) => patchActive(s, (a) => {
          const i = Math.max(0, Math.min(a.items.length - 1, index));
          return { current: i, visited: { ...a.visited, [a.items[i].qid]: true } };
        })),

      checkAnswer: () =>
        set((s) => {
          const a = s.active;
          if (!a || a.config.mode !== 'practice') return {};
          const qid = a.items[a.current].qid;
          const sel = a.answers[qid];
          if (!sel || a.checked[qid]) return {};
          const now = Date.now();
          const { stats, notebook } = recordAnswer(s.stats, s.notebook, qid, sel, now, s.prefs.autoRemoveCorrected);
          return { stats, notebook, lastActivityAt: now, active: { ...a, checked: { ...a.checked, [qid]: true } } };
        }),

      finishQuiz: (auto = false) => {
        const s = get();
        const a = s.active;
        if (!a) return null;
        const now = Date.now();
        const result = gradeSession(a, now, auto || isExpired(a, now));
        let { stats, notebook } = s;
        if (a.config.mode === 'exam') {
          // Exam answers are recorded only on submission.
          for (const it of result.items) {
            if (!it.selected) continue;
            ({ stats, notebook } = recordAnswer(stats, notebook, it.qid, it.selected, result.finishedAt, s.prefs.autoRemoveCorrected));
          }
        }
        set({ stats, notebook, active: null, lastActivityAt: now, results: [result, ...s.results].slice(0, MAX_RESULTS) });
        return result;
      },

      abandonQuiz: () => set({ active: null }),

      removeFromNotebook: (qid) =>
        set((s) => {
          const notebook = { ...s.notebook };
          delete notebook[qid];
          return { notebook };
        }),

      removeCorrected: () =>
        set((s) => ({ notebook: Object.fromEntries(Object.entries(s.notebook).filter(([, e]) => !e.corrected)) })),

      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),

      // Clears student progress only; the question bank is bundled data and is never touched.
      resetProgress: () => set({ ...empty(), prefs: get().prefs }),
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: progressStorage,
      partialize: (s): ProgressSnapshot => ({ prefs: s.prefs, stats: s.stats, notebook: s.notebook, results: s.results, active: s.active, lastActivityAt: s.lastActivityAt }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProgressSnapshot>;
        return { ...current, ...p, prefs: { ...DEFAULT_PREFS, ...p.prefs, marking: { ...DEFAULT_MARKING, ...p.prefs?.marking } } };
      },
    },
  ),
);

/** Helper to build a quiz config with the student's preferences applied. */
export function makeConfig(
  base: Pick<QuizConfig, 'kind' | 'title' | 'questionIds'> & Partial<QuizConfig>,
  prefs: Preferences,
): QuizConfig {
  const mode = base.mode ?? prefs.defaultMode;
  const n = new Set(base.questionIds).size;
  return {
    shuffleQuestions: prefs.shuffleQuestions,
    shuffleOptions: prefs.shuffleOptions,
    marking: prefs.marking,
    durationMin: mode === 'exam' ? Math.max(1, Math.round(n * prefs.examMinutesPerQuestion)) : undefined,
    ...base,
    mode,
  };
}
