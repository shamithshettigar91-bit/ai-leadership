import { BarChart3, CircleCheck, Info, Lightbulb, ListChecks, Target, Trophy, TriangleAlert, CircleDashed } from 'lucide-react';
import { useMemo } from 'react';
import { AccuracyBars, CorrectIncorrectBars, ScoreTrend } from '../components/Charts';
import { useLaunch } from '../components/Launch';
import { cx, EmptyState, PageHeader, pct, ProgressBar, StatCard } from '../components/ui';
import { computeAnalytics, recommend, type Bucket, type Recommendation } from '../lib/analytics';
import { BLOOM_LABEL, idsWhere } from '../lib/questionBank';
import { formatDuration } from '../lib/quiz';
import { navigate } from '../router';
import { makeConfig, useStore } from '../store/useStore';

export function RecommendationList({ recs }: { recs: Recommendation[] }) {
  const prefs = useStore((s) => s.prefs);
  const launch = useLaunch();
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {recs.map((r, i) => {
        const Icon = r.tone === 'warn' ? TriangleAlert : r.tone === 'good' ? CircleCheck : Lightbulb;
        return (
          <div key={i} className={cx('flex gap-3 rounded-xl border p-4', r.tone === 'warn' ? 'border-amber-200 bg-amber-50' : r.tone === 'good' ? 'border-emerald-200 bg-emerald-50' : 'border-blue-200 bg-blue-50')}>
            <Icon size={18} className={cx('mt-0.5 shrink-0', r.tone === 'warn' ? 'text-amber-600' : r.tone === 'good' ? 'text-emerald-600' : 'text-blue-600')} />
            <div className="flex-1">
              <p className="text-sm font-bold text-navy-900">{r.title}</p>
              <p className="mt-0.5 text-sm text-slate-700">{r.text}</p>
              {r.action && (
                <button className="mt-2 text-sm font-semibold text-blue-700 hover:underline"
                  onClick={() => r.action!.notebook ? navigate('/notebook') : launch(makeConfig({ kind: 'module', title: r.action!.module!, subtitle: 'Module-wise practice', questionIds: idsWhere({ modules: [r.action!.module!] }) }, prefs))}>
                  {r.action.label} →
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BucketTable({ rows, label }: { rows: Bucket[]; label: (k: string) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
          <th className="py-2 pr-3 font-semibold">Area</th><th className="px-3 font-semibold">Done</th><th className="px-3 font-semibold">Correct</th><th className="px-3 font-semibold">Incorrect</th><th className="w-1/3 pl-3 font-semibold">Accuracy</th>
        </tr></thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.key} className="border-b border-slate-100 last:border-0">
              <td className="py-2.5 pr-3 font-medium text-navy-900">{label(b.key)}</td>
              <td className="px-3 tabular-nums text-slate-600">{b.attempted}/{b.total}</td>
              <td className="px-3 tabular-nums text-emerald-700">{b.correct}</td>
              <td className="px-3 tabular-nums text-red-600">{b.incorrect}</td>
              <td className="pl-3"><div className="flex items-center gap-2"><ProgressBar size="sm" value={b.accuracy ?? 0} tone={b.accuracy === null ? 'blue' : b.accuracy >= 75 ? 'green' : b.accuracy >= 50 ? 'amber' : 'red'} /><span className="w-12 text-right text-xs font-semibold tabular-nums">{pct(b.accuracy)}</span></div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AnalyticsPage() {
  const { stats, results, notebook } = useStore();
  const a = useMemo(() => computeAnalytics(stats, results), [stats, results]);
  const recs = useMemo(() => recommend(a, notebook), [a, notebook]);
  const toChart = (b: Bucket[], short = (k: string) => k) => b.map((x) => ({ name: short(x.key), accuracy: x.accuracy, correct: x.correct, incorrect: x.incorrect, answered: x.correct + x.incorrect }));
  const trend = results.slice(0, 20).reverse().map((r, i) => ({ name: String(i + 1), score: r.percentage, title: r.config.title }));

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader icon={<BarChart3 size={20} />} title="Performance Analytics" subtitle="Calculated from every answer you have submitted, in practice and exam mode." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Answers submitted" value={a.answerAttempts} icon={<ListChecks size={16} />} tone="navy" />
        <StatCard label="Quizzes completed" value={a.quizzes} icon={<Trophy size={16} />} tone="navy" />
        <StatCard label="Overall accuracy" value={pct(a.accuracy)} icon={<Target size={16} />} tone="amber" />
        <StatCard label="Questions completed" value={a.completed} hint="of 320" icon={<CircleCheck size={16} />} tone="green" />
        <StatCard label="Questions remaining" value={a.remaining} icon={<CircleDashed size={16} />} />
        <StatCard label="Average quiz score" value={pct(a.avgScore)} icon={<BarChart3 size={16} />} tone="blue" />
      </div>

      {a.answerAttempts === 0 ? (
        <EmptyState icon={<BarChart3 />} title="No data yet" text="Complete a few questions and your module, Course Outcome and Bloom's Level performance will appear here." action={<a href="#/modules" className="btn-primary">Start practising</a>} />
      ) : (
        <>
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-900"><Lightbulb size={18} className="text-amber-500" />Recommendations</h2>
            <RecommendationList recs={recs} />
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><Info size={12} />Areas need at least 5 answers before they are ranked as weak or strong.</p>
          </section>

          <section className="card p-6">
            <h2 className="font-bold text-navy-900">Module-wise performance</h2>
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <div><p className="label mb-2">Accuracy</p><AccuracyBars data={toChart(a.byModule, (k) => k.replace('Module ', 'M'))} /></div>
              <div><p className="label mb-2">Answers</p><CorrectIncorrectBars data={toChart(a.byModule, (k) => k.replace('Module ', 'M'))} height={232} /></div>
            </div>
            <div className="mt-6"><BucketTable rows={a.byModule} label={(k) => k} /></div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-6">
              <h2 className="font-bold text-navy-900">Course Outcome performance</h2>
              <div className="mt-3"><AccuracyBars data={toChart(a.byCO)} height={200} /></div>
              <BucketTable rows={a.byCO} label={(k) => k} />
            </section>
            <section className="card p-6">
              <h2 className="font-bold text-navy-900">Bloom's Level performance</h2>
              <div className="mt-3"><AccuracyBars data={toChart(a.byBloom, (k) => BLOOM_LABEL[k])} height={200} /></div>
              <BucketTable rows={a.byBloom} label={(k) => BLOOM_LABEL[k]} />
            </section>
          </div>
        </>
      )}

      {results.length > 0 && (
        <section className="card p-6">
          <h2 className="font-bold text-navy-900">Quiz history</h2>
          {trend.length > 1 && <div className="mt-3"><p className="label mb-2">Score trend (last {trend.length} quizzes)</p><ScoreTrend data={trend} /></div>}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 pr-3">Date</th><th className="px-3">Quiz</th><th className="px-3">Mode</th><th className="px-3">Score</th><th className="px-3">Accuracy</th><th className="px-3">Time</th><th /></tr></thead>
              <tbody>
                {results.slice(0, 50).map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0">
                    <td className="whitespace-nowrap py-2.5 pr-3 text-slate-500">{new Date(r.finishedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</td>
                    <td className="px-3 font-medium text-navy-900">{r.config.title}</td>
                    <td className="px-3"><span className={cx('chip', r.config.mode === 'exam' ? 'bg-navy-50 text-navy-700' : 'bg-emerald-50 text-emerald-700')}>{r.config.mode === 'exam' ? 'Exam' : 'Practice'}</span></td>
                    <td className="whitespace-nowrap px-3 tabular-nums">{r.score}/{r.maxScore} · {r.percentage}%</td>
                    <td className="px-3 tabular-nums">{r.accuracy}%</td>
                    <td className="whitespace-nowrap px-3 text-slate-500">{formatDuration(r.durationSec)}</td>
                    <td className="px-3 text-right"><a href={`#/result/${r.id}`} className="font-semibold text-blue-600 hover:underline">View</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
