import { LETTERS, type MarkingScheme, type NotebookEntry, type OptionLetter, type QuestionStat, type QuizConfig, type QuizResult, type QuizSession } from '../types';
import { getQuestion, MODULES, QUESTIONS } from './questionBank';
import { shuffle, uid } from './random';

export const DEFAULT_MARKING: MarkingScheme = { correct: 1, incorrect: 0, unanswered: 0 };

/** Builds a fresh attempt: unique questions, optional question and option shuffling. */
export function buildSession(config: QuizConfig, now = Date.now()): QuizSession {
  const unique = [...new Set(config.questionIds)].filter((id) => QUESTIONS.some((q) => q.id === id));
  if (unique.length === 0) throw new Error('No questions match this selection.');
  const ordered = config.shuffleQuestions ? shuffle(unique) : unique.slice().sort((a, b) => a - b);
  const items = ordered.map((qid) => ({
    qid,
    optionOrder: config.shuffleOptions ? shuffle(LETTERS) : LETTERS.slice(),
  }));
  return {
    id: uid(),
    config: { ...config, questionIds: ordered },
    items,
    answers: {},
    checked: {},
    marked: {},
    visited: { [items[0].qid]: true },
    current: 0,
    startedAt: now,
    endsAt: config.mode === 'exam' && config.durationMin ? now + config.durationMin * 60_000 : undefined,
  };
}

export function isCorrect(qid: number, selected: OptionLetter | null | undefined): boolean {
  if (!selected) return false;
  const q = getQuestion(qid);
  // Compare by answer TEXT so display shuffling can never change the key.
  return q.options[selected].trim() === q.correctAnswer.trim();
}

export function isExpired(s: QuizSession, now = Date.now()): boolean {
  return s.endsAt !== undefined && now >= s.endsAt;
}

export function remainingSeconds(s: QuizSession, now = Date.now()): number | null {
  return s.endsAt === undefined ? null : Math.max(0, Math.ceil((s.endsAt - now) / 1000));
}

export type NavStatus = 'not-visited' | 'answered' | 'not-answered' | 'marked' | 'answered-marked' | 'correct' | 'incorrect';

export function navStatus(s: QuizSession, qid: number): NavStatus {
  const answered = s.config.mode === 'practice' ? !!s.checked[qid] : !!s.answers[qid];
  if (s.config.mode === 'practice' && s.checked[qid]) return isCorrect(qid, s.answers[qid]) ? 'correct' : 'incorrect';
  if (s.marked[qid]) return answered ? 'answered-marked' : 'marked';
  if (answered) return 'answered';
  return s.visited[qid] ? 'not-answered' : 'not-visited';
}

export function sessionCounts(s: QuizSession) {
  let answered = 0, marked = 0, visited = 0;
  for (const it of s.items) {
    const has = s.config.mode === 'practice' ? !!s.checked[it.qid] : !!s.answers[it.qid];
    if (has) answered++;
    if (s.marked[it.qid]) marked++;
    if (s.visited[it.qid]) visited++;
  }
  return { total: s.items.length, answered, unanswered: s.items.length - answered, marked, notVisited: s.items.length - visited };
}

/** Grades a session. In practice mode only submitted (checked) answers count as attempted. */
export function gradeSession(s: QuizSession, now = Date.now(), autoSubmitted = false): QuizResult {
  const m = s.config.marking;
  let correct = 0, incorrect = 0, unanswered = 0;
  const items = s.items.map((it) => {
    const raw = s.answers[it.qid];
    const selected = s.config.mode === 'practice' ? (s.checked[it.qid] ? raw ?? null : null) : raw ?? null;
    const ok = isCorrect(it.qid, selected);
    if (!selected) unanswered++; else if (ok) correct++; else incorrect++;
    return { qid: it.qid, optionOrder: it.optionOrder, selected, correct: ok, marked: !!s.marked[it.qid] };
  });
  const total = items.length;
  const attempted = correct + incorrect;
  const score = round2(correct * m.correct + incorrect * m.incorrect + unanswered * m.unanswered);
  const maxScore = total * m.correct;
  const finishedAt = s.endsAt && autoSubmitted ? Math.min(now, s.endsAt) : now;
  return {
    id: s.id,
    config: s.config,
    startedAt: s.startedAt,
    finishedAt,
    durationSec: Math.max(0, Math.round((finishedAt - s.startedAt) / 1000)),
    autoSubmitted,
    items,
    total,
    attempted,
    correct,
    incorrect,
    unanswered,
    score,
    maxScore,
    accuracy: attempted ? round1((correct / attempted) * 100) : 0,
    percentage: maxScore ? round1((Math.max(0, score) / maxScore) * 100) : 0,
  };
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Records one answered question into per-question stats and the Wrong Answer Notebook (pure). */
export function recordAnswer(
  stats: Record<number, QuestionStat>,
  notebook: Record<number, NotebookEntry>,
  qid: number,
  selected: OptionLetter,
  at: number,
  autoRemoveCorrected = false,
): { stats: Record<number, QuestionStat>; notebook: Record<number, NotebookEntry> } {
  const ok = isCorrect(qid, selected);
  const prev = stats[qid] ?? { attempts: 0, correct: 0, incorrect: 0, lastSelected: null, lastCorrect: false, lastAt: 0 };
  const nextStats = {
    ...stats,
    [qid]: { attempts: prev.attempts + 1, correct: prev.correct + (ok ? 1 : 0), incorrect: prev.incorrect + (ok ? 0 : 1), lastSelected: selected, lastCorrect: ok, lastAt: at },
  };
  const nextNotebook = { ...notebook };
  const entry = notebook[qid];
  if (!ok) {
    nextNotebook[qid] = {
      qid,
      timesWrong: (entry?.timesWrong ?? 0) + 1,
      lastWrongAnswer: selected,
      firstWrongAt: entry?.firstWrongAt ?? at,
      lastWrongAt: at,
      corrected: false,
      correctedAt: undefined,
      history: [...(entry?.history ?? []), { at, selected, correct: false }],
    };
  } else if (entry) {
    if (autoRemoveCorrected) delete nextNotebook[qid];
    else nextNotebook[qid] = { ...entry, corrected: true, correctedAt: at, history: [...entry.history, { at, selected, correct: true }] };
  }
  return { stats: nextStats, notebook: nextNotebook };
}

/** Picks `count` questions spread as evenly as possible across all 8 modules (for mock tests). */
export function stratifiedByModule(count: number): number[] {
  const n = Math.min(count, QUESTIONS.length);
  const pools = MODULES.map((m) => shuffle(QUESTIONS.filter((q) => q.module === m).map((q) => q.id)));
  const out: number[] = [];
  let i = 0;
  while (out.length < n) {
    const pool = pools[i % pools.length];
    if (pool.length) out.push(pool.pop()!);
    i++;
    if (pools.every((p) => p.length === 0)) break;
  }
  return out;
}

export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}h ${m}m ${s}s` : m ? `${m}m ${s}s` : `${s}s`;
}

export function formatClock(sec: number): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (x: number) => String(x).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
