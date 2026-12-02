import { CircleCheck, CircleX, ClipboardCheck, Clock, Library, ListChecks, NotebookPen, Play, Shuffle, Target, Trophy, CircleDashed, Layers } from 'lucide-react';
import { useMemo } from 'react';
import { useLaunch } from '../components/Launch';
import { accuracyTone, pct, ProgressBar, StatCard, timeAgo } from '../components/ui';
import { computeAnalytics, recommend } from '../lib/analytics';
import { idsWhere, QUESTIONS, SUBJECT_CODE } from '../lib/questionBank';
import { navigate } from '../router';
import { makeConfig, useStore } from '../store/useStore';
import { RecommendationList } from './Analytics';

export function Dashboard() {
  const { stats, results, notebook, prefs, lastActivityAt, active } = useStore();
  const launch = useLaunch();
  const a = useMemo(() => computeAnalytics(stats, results), [stats, results]);
  const recs = useMemo(() => recommend(a, notebook).slice(0, 2), [a, notebook]);
  const last = results[0];

  const startModule = (m: string) => launch(makeConfig({ kind: 'module', title: m, subtitle: 'Module-wise practice', questionIds: idsWhere({ modules: [m] }) }, prefs));

  return (
    <div className="animate-fade-in space-y-8">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-300">Course {SUBJECT_CODE}</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">AI IN LEADERSHIP &amp; GOVERNANCE</h1>
        <p className="mt-1 italic text-navy-200">MCQ Practice and Assessment Portal</p>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full max-w-md">
            <div className="mb-1.5 flex justify-between text-sm"><span className="text-navy-200">Question bank coverage</span><span className="font-semibold tabular-nums">{a.completed} / {QUESTIONS.length}</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-blue-400 transition-all" style={{ width: `${(a.completed / QUESTIONS.length) * 100}%` }} /></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {active ? (
              <button className="btn bg-blue-500 text-white hover:bg-blue-400" onClick={() => navigate('/quiz')}><Play size={16} />Resume quiz</button>
            ) : (
              <button className="btn bg-blue-500 text-white hover:bg-blue-400" onClick={() => launch(makeConfig({ kind: 'full', title: 'Full Question Bank', subtitle: 'All 320 questions', questionIds: QUESTIONS.map((q) => q.id), mode: 'practice' }, prefs))}><Library size={16} />Practise all 320</button>
            )}
            <button className="btn bg-white/10 text-white hover:bg-white/20" onClick={() => navigate('/mock')}><ClipboardCheck size={16} />Mock test</button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Question bank" value={QUESTIONS.length} hint="8 modules · 40 each" icon={<Library size={16} />} tone="navy" />
        <StatCard label="Questions attempted" value={a.completed} hint={`${a.remaining} remaining`} icon={<ListChecks size={16} />} tone="blue" />
        <StatCard label="Correct answers" value={a.correct} icon={<CircleCheck size={16} />} tone="green" />
        <StatCard label="Incorrect answers" value={a.incorrect} icon={<CircleX size={16} />} tone="red" />
        <StatCard label="Overall accuracy" value={pct(a.accuracy)} hint={`${a.answerAttempts} answers submitted`} icon={<Target size={16} />} tone="amber" />
        <StatCard label="Questions remaining" value={a.remaining} icon={<CircleDashed size={16} />} />
        <StatCard label="Total modules" value={8} icon={<Layers size={16} />} />
        <StatCard label="Completed quizzes" value={results.length} icon={<Trophy size={16} />} tone="navy" />
        <StatCard label="Last practice session" value={<span className="text-lg">{timeAgo(lastActivityAt)}</span>} hint={last ? `${last.config.title} · ${last.percentage}%` : 'No quiz completed yet'} icon={<Clock size={16} />} />
        <StatCard label="In Wrong Answer Notebook" value={Object.values(notebook).filter((e) => !e.corrected).length} hint={<a href="#/notebook" className="text-blue-600 hover:underline">Open notebook →</a>} icon={<NotebookPen size={16} />} tone="red" />
      </section>

      {recs.length > 0 && <RecommendationList recs={recs} />}

      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-lg font-bold text-navy-900">Modules</h2>
          <a href="#/modules" className="text-sm font-medium text-blue-600 hover:underline">Module practice options →</a>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {a.byModule.map((m) => (
            <div key={m.key} className="card flex flex-col p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-navy-900">{m.key}</p>
                  <p className="text-xs text-slate-500">{m.total} questions</p>
                </div>
                <span className={`chip ${m.accuracy === null ? 'bg-slate-100 text-slate-500' : accuracyTone(m.accuracy) === 'green' ? 'bg-emerald-50 text-emerald-700' : accuracyTone(m.accuracy) === 'amber' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                  {m.accuracy === null ? 'Not started' : `${m.accuracy}% acc.`}
                </span>
              </div>
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-xs text-slate-500"><span>Completed</span><span className="tabular-nums">{m.attempted}/{m.total}</span></div>
                <ProgressBar value={(m.attempted / m.total) * 100} tone={m.attempted === m.total ? 'green' : 'blue'} />
              </div>
              <button className="btn-secondary mt-4 w-full" onClick={() => startModule(m.key)}><Play size={15} />{m.attempted ? 'Practise again' : 'Start practice'}</button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { href: '#/co', icon: Target, title: 'Course Outcome Practice', text: 'CO1–CO4 · 80 questions each' },
          { href: '#/mixed', icon: Shuffle, title: 'Mixed Quiz', text: 'Build a custom quiz with filters' },
          { href: '#/analytics', icon: Trophy, title: 'Performance Analytics', text: 'Find weak and strong areas' },
        ].map(({ href, icon: Icon, title, text }) => (
          <a key={href} href={href} className="card group flex items-center gap-4 p-5 transition hover:border-blue-300">
            <span className="rounded-lg bg-blue-50 p-2.5 text-blue-600"><Icon size={20} /></span>
            <span><span className="block font-semibold text-navy-900 group-hover:text-blue-700">{title}</span><span className="text-sm text-slate-500">{text}</span></span>
          </a>
        ))}
      </section>
    </div>
  );
}
