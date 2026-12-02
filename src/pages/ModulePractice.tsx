import { Layers, Library, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLaunch } from '../components/Launch';
import { modeHint, ModeSettings } from '../components/ModeSettings';
import { PageHeader, ProgressBar, pct } from '../components/ui';
import { computeAnalytics } from '../lib/analytics';
import { idsWhere, QUESTIONS } from '../lib/questionBank';
import { makeConfig, useStore } from '../store/useStore';
import type { QuizMode } from '../types';

export function ModulesPage() {
  const { prefs, stats, results } = useStore();
  const launch = useLaunch();
  const [mode, setMode] = useState<QuizMode>(prefs.defaultMode);
  const [minutes, setMinutes] = useState(40);
  const [fullMinutes, setFullMinutes] = useState(320);
  const a = useMemo(() => computeAnalytics(stats, results), [stats, results]);

  const start = (title: string, ids: number[], kind: 'module' | 'full', mins: number) =>
    launch(makeConfig({ kind, title, subtitle: kind === 'full' ? 'Full question bank' : 'Module-wise practice', questionIds: ids, mode, durationMin: mode === 'exam' ? mins : undefined }, prefs));

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<Layers size={20} />} title="Module Practice" subtitle="Practise one module at a time (40 questions each), or work through the entire 320-question bank." />
      <div className="card mb-6 p-5">
        <ModeSettings mode={mode} setMode={setMode} minutes={minutes} setMinutes={setMinutes} />
        <p className="mt-3 text-xs text-slate-500">{modeHint(mode)} Questions and options are shuffled on every attempt.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {a.byModule.map((m) => (
          <div key={m.key} className="card p-5">
            <p className="font-bold text-navy-900">{m.key}</p>
            <p className="text-xs text-slate-500">{m.total} questions · accuracy {pct(m.accuracy)}</p>
            <div className="mt-4 mb-1 flex justify-between text-xs text-slate-500"><span>Completed</span><span>{m.attempted}/{m.total}</span></div>
            <ProgressBar value={(m.attempted / m.total) * 100} />
            <div className="mt-2 flex justify-between text-xs text-slate-500"><span>Last answer correct</span><span>{m.mastered}/{m.total}</span></div>
            <ProgressBar value={(m.mastered / m.total) * 100} tone="green" size="sm" className="mt-1" />
            <button className="btn-primary mt-4 w-full" onClick={() => start(m.key, idsWhere({ modules: [m.key] }), 'module', minutes)}><Play size={15} />Start {mode === 'exam' ? 'exam' : 'practice'}</button>
          </div>
        ))}
      </div>

      <div className="card mt-8 flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-4">
          <span className="h-fit rounded-lg bg-navy-50 p-3 text-navy-700"><Library size={22} /></span>
          <div>
            <h2 className="font-bold text-navy-900">Full Question Bank Practice</h2>
            <p className="text-sm text-slate-500">All {QUESTIONS.length} questions from all 8 modules, randomised, no repeats. Your answers are saved as you move between questions, and an unfinished attempt resumes after closing the browser.</p>
            {mode === 'exam' && (
              <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">Timer <input type="number" min={1} max={600} value={fullMinutes} onChange={(e) => setFullMinutes(Math.max(1, Number(e.target.value) || 1))} className="input w-20 py-1.5" /> minutes</label>
            )}
          </div>
        </div>
        <button className="btn-blue shrink-0" onClick={() => start('Full Question Bank', QUESTIONS.map((q) => q.id), 'full', fullMinutes)}><Play size={15} />Start all {QUESTIONS.length}</button>
      </div>
    </div>
  );
}
