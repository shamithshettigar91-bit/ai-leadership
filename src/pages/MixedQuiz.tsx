import { Play, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { useLaunch } from '../components/Launch';
import { modeHint, ModeSettings } from '../components/ModeSettings';
import { cx, PageHeader, Toggle } from '../components/ui';
import { BLOOM_LABEL, BLOOMS_LEVELS, COURSE_OUTCOMES, filterQuestions, MODULES } from '../lib/questionBank';
import { shuffle } from '../lib/random';
import { makeConfig, useStore } from '../store/useStore';
import type { QuizMode } from '../types';

const PRESETS = [10, 20, 30, 40, 50];

function MultiPick({ label, all, value, onChange, render }: { label: string; all: string[]; value: string[]; onChange: (v: string[]) => void; render?: (k: string) => string }) {
  const isAll = value.length === 0;
  return (
    <div>
      <p className="label mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => onChange([])} className={cx('rounded-lg border px-3 py-1.5 text-sm font-medium', isAll ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50')}>All</button>
        {all.map((k) => {
          const on = value.includes(k);
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k])}
              className={cx('rounded-lg border px-3 py-1.5 text-sm font-medium', on ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50')}>
              {render ? render(k) : k}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MixedPage() {
  const { prefs } = useStore();
  const launch = useLaunch();
  const [modules, setModules] = useState<string[]>([]);
  const [cos, setCos] = useState<string[]>([]);
  const [blooms, setBlooms] = useState<string[]>([]);
  const [count, setCount] = useState(20);
  const [custom, setCustom] = useState(false);
  const [mode, setMode] = useState<QuizMode>(prefs.defaultMode);
  const [minutes, setMinutes] = useState(20);
  const [shuffleQ, setShuffleQ] = useState(prefs.shuffleQuestions);
  const [shuffleO, setShuffleO] = useState(prefs.shuffleOptions);

  const pool = filterQuestions({ modules, courseOutcomes: cos, bloomsLevels: blooms });
  const n = Math.min(count, pool.length);

  const start = () => {
    // Random sample from the real bank — never generates new questions.
    const ids = shuffle(pool.map((q) => q.id)).slice(0, n);
    const parts = [modules.length ? modules.map((m) => m.replace('Module ', 'M')).join(',') : 'All modules', cos.length ? cos.join(',') : '', blooms.length ? blooms.join(',') : ''].filter(Boolean);
    launch(makeConfig({ kind: 'mixed', title: `Mixed Quiz · ${n} Qs`, subtitle: parts.join(' · '), questionIds: ids, mode, durationMin: mode === 'exam' ? minutes : undefined, shuffleQuestions: shuffleQ, shuffleOptions: shuffleO }, prefs));
  };

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<Shuffle size={20} />} title="Mixed Quiz" subtitle="Build a custom quiz from the question bank. Questions are sampled from the real bank only." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="card space-y-6 p-6">
          <div>
            <p className="label mb-2">Number of questions</p>
            <div className="flex flex-wrap items-center gap-2">
              {PRESETS.map((p) => (
                <button key={p} type="button" onClick={() => { setCount(p); setCustom(false); setMinutes(p); }} className={cx('rounded-lg border px-4 py-1.5 text-sm font-semibold', !custom && count === p ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50')}>{p}</button>
              ))}
              <button type="button" onClick={() => setCustom(true)} className={cx('rounded-lg border px-4 py-1.5 text-sm font-semibold', custom ? 'border-navy-800 bg-navy-800 text-white' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50')}>Custom</button>
              {custom && <input type="number" min={1} max={320} value={count} onChange={(e) => { const v = Math.max(1, Math.min(320, Number(e.target.value) || 1)); setCount(v); setMinutes(v); }} className="input w-24 py-1.5" aria-label="Custom number of questions" />}
            </div>
          </div>
          <MultiPick label="Modules" all={MODULES} value={modules} onChange={setModules} render={(m) => m.replace('Module', 'M')} />
          <MultiPick label="Course Outcome" all={COURSE_OUTCOMES} value={cos} onChange={setCos} />
          <MultiPick label="Bloom's Level" all={BLOOMS_LEVELS} value={blooms} onChange={setBlooms} render={(k) => BLOOM_LABEL[k]} />
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            <Toggle checked={shuffleQ} onChange={setShuffleQ} label="Randomise question order" />
            <Toggle checked={shuffleO} onChange={setShuffleO} label="Randomise option order" hint="The correct answer is tracked by its text, so shuffling never changes it." />
          </div>
        </div>

        <div className="card h-fit space-y-4 p-6 lg:sticky lg:top-6">
          <div>
            <p className="label">Matching questions</p>
            <p className="text-3xl font-extrabold text-navy-900 tabular-nums">{pool.length}</p>
            {count > pool.length && pool.length > 0 && <p className="text-xs text-amber-600">Only {pool.length} questions match — the quiz will use all of them.</p>}
            {pool.length === 0 && <p className="text-xs text-red-600">No questions match these filters.</p>}
          </div>
          <ModeSettings mode={mode} setMode={setMode} minutes={minutes} setMinutes={setMinutes} />
          <p className="text-xs text-slate-500">{modeHint(mode)}</p>
          <button className="btn-primary w-full" disabled={pool.length === 0} onClick={start}><Play size={15} />Start {n} question{n === 1 ? '' : 's'}</button>
        </div>
      </div>
    </div>
  );
}
