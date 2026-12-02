import { Brain, Play, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLaunch } from '../components/Launch';
import { modeHint, ModeSettings } from '../components/ModeSettings';
import { cx, PageHeader, pct, ProgressBar } from '../components/ui';
import { computeAnalytics } from '../lib/analytics';
import { BLOOM_LABEL, filterQuestions } from '../lib/questionBank';
import { makeConfig, useStore } from '../store/useStore';
import type { QuizMode } from '../types';

const COPY = {
  co: { title: 'Course Outcome Practice', icon: Target, sub: 'Practise questions mapped to each Course Outcome (CO1–CO4).' },
  bloom: { title: "Bloom's Level Practice", icon: Brain, sub: "Practise by the cognitive level of the question in Bloom's Taxonomy: L1 (remember/recall) and L2 (understand/explain)." },
};

export function CategoryPage({ kind }: { kind: 'co' | 'bloom' }) {
  const { prefs, stats, results } = useStore();
  const launch = useLaunch();
  const a = useMemo(() => computeAnalytics(stats, results), [stats, results]);
  const buckets = kind === 'co' ? a.byCO : a.byBloom;
  const [sel, setSel] = useState(buckets[0].key);
  const [mode, setMode] = useState<QuizMode>(prefs.defaultMode);
  const pool = filterQuestions(kind === 'co' ? { courseOutcomes: [sel] } : { bloomsLevels: [sel] });
  const [minutes, setMinutes] = useState(pool.length);
  const c = COPY[kind];
  const b = buckets.find((x) => x.key === sel)!;

  const byModule = pool.reduce<Record<string, number>>((m, q) => ((m[q.module] = (m[q.module] ?? 0) + 1), m), {});

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<c.icon size={20} />} title={c.title} subtitle={c.sub} />
      <div className={cx('grid gap-3', kind === 'co' ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2')}>
        {buckets.map((x) => (
          <button key={x.key} onClick={() => { setSel(x.key); setMinutes(x.total); }}
            className={cx('card p-5 text-left transition', sel === x.key ? 'border-blue-500 ring-2 ring-blue-500/20' : 'hover:border-slate-300')}>
            <p className="text-xl font-extrabold text-navy-900">{kind === 'bloom' ? BLOOM_LABEL[x.key] : x.key}</p>
            <p className="text-sm text-slate-500">{x.total} questions</p>
            <ProgressBar value={(x.attempted / x.total) * 100} size="sm" className="mt-3" />
            <p className="mt-1.5 text-xs text-slate-500">{x.attempted}/{x.total} done · accuracy {pct(x.accuracy)}</p>
          </button>
        ))}
      </div>

      <div className="card mt-6 p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-lg font-bold text-navy-900">{kind === 'bloom' ? BLOOM_LABEL[sel] : sel} — {pool.length} questions</h2>
          <p className="text-sm text-slate-500">{b.attempted} attempted · {b.correct} correct · {b.incorrect} incorrect</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(byModule).sort().map(([m, n]) => <span key={m} className="chip bg-slate-100 text-slate-600">{m}: {n}</span>)}
        </div>
        <div className="mt-5"><ModeSettings mode={mode} setMode={setMode} minutes={minutes} setMinutes={setMinutes} /></div>
        <p className="mt-3 text-xs text-slate-500">{modeHint(mode)}</p>
        <button className="btn-primary mt-5" onClick={() => launch(makeConfig({ kind, title: kind === 'bloom' ? `Bloom's ${sel}` : sel, subtitle: c.title, questionIds: pool.map((q) => q.id), mode, durationMin: mode === 'exam' ? minutes : undefined }, prefs))}>
          <Play size={15} />Start {pool.length} questions
        </button>
      </div>
    </div>
  );
}
