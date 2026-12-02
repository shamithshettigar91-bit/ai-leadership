import { CircleCheck, CircleX, Clock, Eye, Home, ListChecks, RotateCcw, Shuffle, Target, Trophy, CircleDashed, Timer } from 'lucide-react';
import { AccuracyBars, SplitBar } from '../components/Charts';
import { useLaunch } from '../components/Launch';
import { EmptyState, PageHeader, ProgressBar, StatCard } from '../components/ui';
import { getQuestion, MODULES } from '../lib/questionBank';
import { formatDuration } from '../lib/quiz';
import { navigate } from '../router';
import { useStore } from '../store/useStore';

export function ResultPage({ id }: { id?: string }) {
  const r = useStore((s) => s.results.find((x) => x.id === id));
  const launch = useLaunch();
  if (!r) return <EmptyState icon={<Trophy />} title="Result not found" text="This result may have been cleared when progress was reset." action={<a href="#/" className="btn-primary">Dashboard</a>} />;

  const wrongIds = r.items.filter((i) => i.selected && !i.correct).map((i) => i.qid);
  const missedIds = r.items.filter((i) => !i.correct).map((i) => i.qid);
  const grade = r.percentage >= 85 ? ['Excellent', 'text-emerald-600'] : r.percentage >= 70 ? ['Good', 'text-blue-600'] : r.percentage >= 50 ? ['Fair', 'text-amber-600'] : ['Needs practice', 'text-red-600'];

  const modRows = MODULES.map((m) => {
    const its = r.items.filter((i) => getQuestion(i.qid).module === m);
    const answered = its.filter((i) => i.selected).length;
    const correct = its.filter((i) => i.correct).length;
    return { name: m.replace('Module ', 'M'), total: its.length, answered, correct, accuracy: answered ? Math.round((correct / answered) * 1000) / 10 : null };
  }).filter((x) => x.total > 0);

  const retry = (ids: number[], title: string) =>
    launch({ ...r.config, kind: 'retry', title, subtitle: `From: ${r.config.title}`, questionIds: ids, durationMin: r.config.mode === 'exam' ? Math.max(1, Math.round((r.config.durationMin ?? ids.length) * (ids.length / r.total))) : undefined });

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader icon={<Trophy size={20} />} title="Quiz result" subtitle={<>{r.config.title} · {r.config.mode === 'exam' ? 'Exam Mode' : 'Practice Mode'} · {new Date(r.finishedAt).toLocaleString()}{r.autoSubmitted && <span className="ml-2 chip bg-amber-50 text-amber-700"><Timer size={12} />Auto-submitted at time-out</span>}</>} />

      <div className="card grid gap-6 p-6 md:grid-cols-[220px_1fr] md:items-center">
        <div className="text-center md:border-r md:border-slate-100 md:pr-6">
          <p className="label">Final score</p>
          <p className="mt-1 text-5xl font-extrabold tabular-nums text-navy-900">{r.score}<span className="text-2xl text-slate-400">/{r.maxScore}</span></p>
          <p className={`mt-1 font-semibold ${grade[1]}`}>{r.percentage}% · {grade[0]}</p>
        </div>
        <div className="space-y-4">
          <SplitBar correct={r.correct} incorrect={r.incorrect} unanswered={r.unanswered} />
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Accuracy on attempted questions</span><span className="font-semibold">{r.accuracy}%</span></div>
            <ProgressBar value={r.accuracy} tone={r.accuracy >= 75 ? 'green' : r.accuracy >= 50 ? 'amber' : 'red'} />
          </div>
          <p className="text-xs text-slate-500">Marking: +{r.config.marking.correct} correct · {r.config.marking.incorrect} incorrect · {r.config.marking.unanswered} unanswered</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total questions" value={r.total} icon={<ListChecks size={16} />} tone="navy" />
        <StatCard label="Attempted" value={r.attempted} icon={<Target size={16} />} tone="blue" />
        <StatCard label="Correct" value={r.correct} icon={<CircleCheck size={16} />} tone="green" />
        <StatCard label="Incorrect" value={r.incorrect} icon={<CircleX size={16} />} tone="red" />
        <StatCard label="Unanswered" value={r.unanswered} icon={<CircleDashed size={16} />} />
        <StatCard label="Accuracy" value={`${r.accuracy}%`} icon={<Target size={16} />} tone="amber" />
        <StatCard label="Score" value={`${r.score}/${r.maxScore}`} icon={<Trophy size={16} />} tone="navy" />
        <StatCard label="Time taken" value={<span className="text-xl">{formatDuration(r.durationSec)}</span>} hint={r.config.durationMin ? `of ${r.config.durationMin} min allowed` : undefined} icon={<Clock size={16} />} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" onClick={() => navigate(`/review/${r.id}`)}><Eye size={16} />Review all questions</button>
        <button className="btn-secondary" disabled={!wrongIds.length} onClick={() => retry(wrongIds, `Retry incorrect · ${wrongIds.length} Qs`)}><RotateCcw size={16} />Retry incorrect ({wrongIds.length})</button>
        {r.unanswered > 0 && <button className="btn-secondary" onClick={() => retry(missedIds, `Retry missed · ${missedIds.length} Qs`)}><RotateCcw size={16} />Retry incorrect + unanswered ({missedIds.length})</button>}
        <button className="btn-secondary" onClick={() => launch({ ...r.config, shuffleQuestions: true, shuffleOptions: true })}><Shuffle size={16} />Retake with new shuffle</button>
        <button className="btn-ghost" onClick={() => navigate('/')}><Home size={16} />Dashboard</button>
      </div>

      {modRows.length > 1 && (
        <div className="card p-6">
          <h2 className="font-bold text-navy-900">Accuracy by module in this quiz</h2>
          <p className="mb-3 text-xs text-slate-500">Green ≥ 75% · amber 50–74% · red &lt; 50% · grey = none attempted. Hover a bar for details.</p>
          <AccuracyBars data={modRows} />
        </div>
      )}
    </div>
  );
}
