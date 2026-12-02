import type { NotebookEntry, QuestionStat, QuizResult } from '../types';
import { BLOOMS_LEVELS, COURSE_OUTCOMES, MODULES, QUESTIONS } from './questionBank';

export interface Bucket {
  key: string;
  total: number; // questions in bank for this bucket
  attempted: number; // unique questions attempted
  correct: number; // answer attempts correct
  incorrect: number;
  accuracy: number | null; // null if no attempts
  mastered: number; // unique questions whose latest answer is correct
}

function bucketize(stats: Record<number, QuestionStat>, key: 'module' | 'courseOutcome' | 'bloomsLevel', keys: string[]): Bucket[] {
  return keys.map((k) => {
    const qs = QUESTIONS.filter((q) => q[key] === k);
    let attempted = 0, correct = 0, incorrect = 0, mastered = 0;
    for (const q of qs) {
      const s = stats[q.id];
      if (!s) continue;
      attempted++;
      correct += s.correct;
      incorrect += s.incorrect;
      if (s.lastCorrect) mastered++;
    }
    const n = correct + incorrect;
    return { key: k, total: qs.length, attempted, correct, incorrect, mastered, accuracy: n ? Math.round((correct / n) * 1000) / 10 : null };
  });
}

export function computeAnalytics(stats: Record<number, QuestionStat>, results: QuizResult[]) {
  const values = Object.values(stats);
  const correct = values.reduce((a, s) => a + s.correct, 0);
  const incorrect = values.reduce((a, s) => a + s.incorrect, 0);
  const answerAttempts = correct + incorrect;
  const completed = values.length;
  const avgScore = results.length ? Math.round((results.reduce((a, r) => a + r.percentage, 0) / results.length) * 10) / 10 : null;
  return {
    answerAttempts,
    correct,
    incorrect,
    accuracy: answerAttempts ? Math.round((correct / answerAttempts) * 1000) / 10 : null,
    completed,
    remaining: QUESTIONS.length - completed,
    quizzes: results.length,
    avgScore,
    byModule: bucketize(stats, 'module', MODULES),
    byCO: bucketize(stats, 'courseOutcome', COURSE_OUTCOMES),
    byBloom: bucketize(stats, 'bloomsLevel', BLOOMS_LEVELS),
  };
}

export type Analytics = ReturnType<typeof computeAnalytics>;

const MIN_ATTEMPTS = 5;

export interface Recommendation {
  tone: 'info' | 'warn' | 'good';
  title: string;
  text: string;
  action?: { label: string; module?: string; notebook?: boolean };
}

/** Builds recommendations only from recorded attempt data. */
export function recommend(a: Analytics, notebook: Record<number, NotebookEntry>): Recommendation[] {
  const recs: Recommendation[] = [];
  if (a.answerAttempts === 0) {
    return [{ tone: 'info', title: 'Start practising', text: 'No attempts recorded yet. Begin with Module 1 in Practice Mode to build your baseline.', action: { label: 'Practise Module 1', module: 'Module 1' } }];
  }
  const openWrong = Object.values(notebook).filter((e) => !e.corrected);
  const wrongIn = (m: string) => openWrong.filter((e) => QUESTIONS.find((q) => q.id === e.qid)?.module === m).length;

  const rated = a.byModule.filter((b) => b.accuracy !== null && b.correct + b.incorrect >= MIN_ATTEMPTS);
  if (rated.length) {
    const weakest = rated.reduce((w, b) => (b.accuracy! < w.accuracy! ? b : w));
    const strongest = rated.reduce((w, b) => (b.accuracy! > w.accuracy! ? b : w));
    const n = wrongIn(weakest.key);
    if (weakest.accuracy! < 85) {
      recs.push({
        tone: 'warn',
        title: `Weakest area: ${weakest.key} (${weakest.accuracy}% accuracy)`,
        text: n
          ? `Your weakest area is ${weakest.key}. Practise the ${n} incorrect question${n === 1 ? '' : 's'} from this module in your Wrong Answer Notebook before attempting the full mock test.`
          : `Your weakest area is ${weakest.key}. Re-practise this module before attempting the full mock test.`,
        action: { label: `Practise ${weakest.key}`, module: weakest.key },
      });
    }
    if (rated.length > 1 && strongest.key !== weakest.key)
      recs.push({ tone: 'good', title: `Strongest area: ${strongest.key}`, text: `You are answering ${strongest.accuracy}% correctly in ${strongest.key}.` });
  }

  const weakCO = a.byCO.filter((b) => b.accuracy !== null && b.correct + b.incorrect >= MIN_ATTEMPTS).sort((x, y) => x.accuracy! - y.accuracy!)[0];
  if (weakCO && weakCO.accuracy! < 75) recs.push({ tone: 'warn', title: `${weakCO.key} needs attention`, text: `Accuracy on ${weakCO.key} questions is ${weakCO.accuracy}%. Use Course Outcome Practice to target it.` });

  const [l1, l2] = a.byBloom;
  if (l1.accuracy !== null && l2.accuracy !== null && l1.correct + l1.incorrect >= MIN_ATTEMPTS && l2.correct + l2.incorrect >= MIN_ATTEMPTS && Math.abs(l1.accuracy - l2.accuracy) >= 10) {
    const low = l1.accuracy < l2.accuracy ? l1 : l2;
    recs.push({ tone: 'info', title: `${low.key} questions are harder for you`, text: `L1 accuracy is ${l1.accuracy}% and L2 accuracy is ${l2.accuracy}%. Use Bloom's Level Practice on ${low.key}.` });
  }

  const untouched = a.byModule.filter((b) => b.attempted === 0).map((b) => b.key);
  if (untouched.length) recs.push({ tone: 'info', title: 'Coverage gap', text: `You have not attempted any questions from ${listJoin(untouched)} yet.`, action: { label: `Start ${untouched[0]}`, module: untouched[0] } });

  if (openWrong.length) recs.push({ tone: 'info', title: `${openWrong.length} question${openWrong.length === 1 ? '' : 's'} waiting in your Wrong Answer Notebook`, text: 'Retrying these until you answer them correctly is the fastest way to raise your score.', action: { label: 'Open notebook', notebook: true } });

  if (!recs.some((r) => r.tone === 'warn') && a.accuracy !== null && a.accuracy >= 85 && a.completed >= 200)
    recs.unshift({ tone: 'good', title: 'Ready for a full mock test', text: `You have covered ${a.completed} of 320 questions at ${a.accuracy}% accuracy.` });
  return recs;
}

function listJoin(xs: string[]) {
  return xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
