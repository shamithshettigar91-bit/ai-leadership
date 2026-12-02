import { ClipboardCheck, Clock, Play } from 'lucide-react';
import { useState } from 'react';
import { useLaunch } from '../components/Launch';
import { cx, PageHeader } from '../components/ui';
import { stratifiedByModule } from '../lib/quiz';
import { makeConfig, useStore } from '../store/useStore';

const OPTIONS = [
  { n: 40, label: 'Quick mock', note: '5 per module' },
  { n: 80, label: 'Standard mock', note: '10 per module' },
  { n: 160, label: 'Extended mock', note: '20 per module' },
  { n: 320, label: 'Complete bank', note: 'All 320 questions' },
];

export function MockPage() {
  const { prefs, results } = useStore();
  const launch = useLaunch();
  const [n, setN] = useState(80);
  const [minutes, setMinutes] = useState(80);
  const m = prefs.marking;
  const mocks = results.filter((r) => r.config.kind === 'mock').slice(0, 5);

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<ClipboardCheck size={20} />} title="Full Mock Test" subtitle="A timed exam that draws an equal number of questions from every module." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card p-6">
          <p className="label mb-3">Test length</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {OPTIONS.map((o) => (
              <button key={o.n} onClick={() => { setN(o.n); setMinutes(Math.round(o.n * prefs.examMinutesPerQuestion)); }}
                className={cx('rounded-xl border p-4 text-left transition', n === o.n ? 'border-blue-500 bg-blue-50/50 ring-2 ring-blue-500/20' : 'border-slate-200 hover:border-slate-300')}>
                <p className="text-2xl font-extrabold text-navy-900">{o.n}<span className="ml-1 text-sm font-medium text-slate-500">questions</span></p>
                <p className="text-sm font-semibold text-slate-700">{o.label}</p>
                <p className="text-xs text-slate-500">{o.note}</p>
              </button>
            ))}
          </div>
          <label className="mt-6 flex items-center gap-2 text-sm text-slate-700"><Clock size={16} className="text-slate-400" />Duration
            <input type="number" min={1} max={600} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))} className="input w-24 py-1.5" /> minutes</label>
        </div>
        <div className="card h-fit p-6">
          <h2 className="font-bold text-navy-900">Exam rules</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>• {n} questions, {minutes} minutes</li>
            <li>• Correct: +{m.correct} · Incorrect: {m.incorrect} · Unanswered: {m.unanswered}</li>
            <li>• Negative marking: {m.incorrect < 0 ? 'Enabled' : 'Disabled'} <a href="#/settings" className="text-blue-600 hover:underline">(change)</a></li>
            <li>• No feedback until you submit</li>
            <li>• Auto-submits when the timer reaches zero</li>
            <li>• You can navigate and mark questions for review</li>
          </ul>
          <button className="btn-primary mt-5 w-full" onClick={() => launch(makeConfig({ kind: 'mock', title: `Mock Test · ${n} Qs`, subtitle: 'Full mock examination', questionIds: stratifiedByModule(n), mode: 'exam', durationMin: minutes, shuffleQuestions: true }, prefs))}>
            <Play size={15} />Begin mock test
          </button>
        </div>
      </div>
      {mocks.length > 0 && (
        <div className="card mt-6 p-6">
          <h2 className="mb-3 font-bold text-navy-900">Recent mock tests</h2>
          <div className="divide-y divide-slate-100">
            {mocks.map((r) => (
              <a key={r.id} href={`#/result/${r.id}`} className="flex items-center justify-between py-2.5 text-sm hover:text-blue-700">
                <span>{new Date(r.finishedAt).toLocaleString()} · {r.total} Qs</span>
                <span className="font-semibold tabular-nums">{r.score}/{r.maxScore} ({r.percentage}%)</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
