import { CircleCheck, NotebookPen, Play, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLaunch } from '../components/Launch';
import { cx, EmptyState, MetaChips, Modal, PageHeader, Segmented } from '../components/ui';
import { BLOOM_LABEL, getQuestion, MODULES } from '../lib/questionBank';
import { makeConfig, useStore } from '../store/useStore';
import { LETTERS, type QuizMode } from '../types';

export function NotebookPage() {
  const { notebook, prefs, removeFromNotebook, removeCorrected } = useStore();
  const launch = useLaunch();
  const [mod, setMod] = useState('all');
  const [view, setView] = useState<'open' | 'corrected' | 'all'>('open');
  const [sort, setSort] = useState<'times' | 'recent' | 'id'>('times');
  const [mode, setMode] = useState<QuizMode>('practice');
  const [remove, setRemove] = useState<number | null>(null);

  const all = Object.values(notebook);
  const openCount = all.filter((e) => !e.corrected).length;
  const entries = useMemo(() => all
    .filter((e) => (mod === 'all' || getQuestion(e.qid).module === mod) && (view === 'all' || (view === 'open' ? !e.corrected : e.corrected)))
    .sort((a, b) => sort === 'times' ? b.timesWrong - a.timesWrong || b.lastWrongAt - a.lastWrongAt : sort === 'recent' ? b.lastWrongAt - a.lastWrongAt : a.qid - b.qid),
  [all, mod, view, sort]);

  const practise = (ids: number[], title: string) => launch(makeConfig({ kind: 'notebook', title, subtitle: 'Wrong Answer Notebook', questionIds: ids, mode }, prefs));
  const openInFilter = entries.filter((e) => !e.corrected).map((e) => e.qid);
  const modCounts = MODULES.map((m) => [m, all.filter((e) => !e.corrected && getQuestion(e.qid).module === m).length] as const);

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<NotebookPen size={20} />} title="Wrong Answer Notebook"
        subtitle="Every question you answer incorrectly is saved here automatically. Answer it correctly in a later attempt to mark it corrected." />
      {all.length === 0 ? (
        <EmptyState icon={<NotebookPen />} title="Your notebook is empty" text="Incorrect answers from Practice and Exam Mode will appear here, with how many times you missed each question." action={<a href="#/modules" className="btn-primary">Start practising</a>} />
      ) : (
        <>
          <div className="card mb-5 space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented value={view} onChange={setView} options={[{ value: 'open', label: `To fix (${openCount})` }, { value: 'corrected', label: `Corrected (${all.length - openCount})` }, { value: 'all', label: `All (${all.length})` }]} />
              <select className="input w-auto py-1.5" value={mod} onChange={(e) => setMod(e.target.value)} aria-label="Filter by module">
                <option value="all">All modules</option>
                {modCounts.map(([m, n]) => <option key={m} value={m}>{m} ({n} to fix)</option>)}
              </select>
              <select className="input w-auto py-1.5" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort">
                <option value="times">Most missed first</option><option value="recent">Most recent first</option><option value="id">Question ID</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <Segmented value={mode} onChange={setMode} options={[{ value: 'practice', label: 'Practice' }, { value: 'exam', label: 'Exam' }]} />
              <button className="btn-primary" disabled={!openInFilter.length} onClick={() => practise(openInFilter, `Notebook${mod !== 'all' ? ' · ' + mod : ''} · ${openInFilter.length} Qs`)}><Play size={15} />Practise {openInFilter.length} to fix</button>
              <button className="btn-secondary" disabled={!all.length} onClick={() => practise(all.map((e) => e.qid), `All mistakes · ${all.length} Qs`)}><RotateCcw size={15} />Retry all {all.length} ever missed</button>
              {all.length - openCount > 0 && <button className="btn-ghost text-emerald-700" onClick={removeCorrected}><CircleCheck size={15} />Clear corrected</button>}
            </div>
          </div>

          {entries.length === 0 && <EmptyState icon={<CircleCheck />} title="Nothing here" text="No entries match this filter." />}
          <div className="space-y-4">
            {entries.map((e) => {
              const q = getQuestion(e.qid);
              return (
                <article key={e.qid} className={cx('card p-5', e.corrected && 'bg-emerald-50/30')}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-semibold text-slate-500">ID {q.id}</span>
                      <span className={cx('chip', e.timesWrong >= 3 ? 'bg-red-100 text-red-700' : 'bg-red-50 text-red-600')}>Missed {e.timesWrong}×</span>
                      {e.corrected ? <span className="chip bg-emerald-100 text-emerald-700"><CircleCheck size={12} />Corrected {e.correctedAt ? new Date(e.correctedAt).toLocaleDateString() : ''}</span> : <span className="chip bg-amber-50 text-amber-700">Not yet corrected</span>}
                    </div>
                    <MetaChips module={q.module} co={q.courseOutcome} bloom={BLOOM_LABEL[q.bloomsLevel]} />
                  </div>
                  <h3 className="font-semibold leading-relaxed text-navy-950">{q.question}</h3>
                  <ul className="mt-3 space-y-1.5">
                    {LETTERS.map((L) => (
                      <li key={L} className={cx('flex gap-2 rounded-lg px-3 py-2 text-sm', L === q.correctOption ? 'bg-emerald-50 text-emerald-900' : L === e.lastWrongAnswer ? 'bg-red-50 text-red-900' : 'text-slate-600')}>
                        <span className="font-bold">{L}.</span><span className="flex-1">{q.options[L]}</span>
                        {L === q.correctOption && <span className="shrink-0 text-xs font-semibold text-emerald-700">Correct answer</span>}
                        {L === e.lastWrongAnswer && <span className="shrink-0 text-xs font-semibold text-red-700">Your last wrong answer</span>}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>History: {e.history.map((h, i) => <span key={i} title={new Date(h.at).toLocaleString()} className={cx('mx-0.5 inline-block h-2.5 w-2.5 rounded-full', h.correct ? 'bg-emerald-500' : 'bg-red-500')} />)} · last missed {new Date(e.lastWrongAt).toLocaleDateString()}</span>
                    <button className="inline-flex items-center gap-1 rounded px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-red-600" onClick={() => setRemove(e.qid)}><Trash2 size={13} />Remove</button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      <Modal open={remove !== null} onClose={() => setRemove(null)} title="Remove from notebook?"
        footer={<><button className="btn-secondary" onClick={() => setRemove(null)}>Cancel</button><button className="btn-danger" onClick={() => { removeFromNotebook(remove!); setRemove(null); }}>Remove</button></>}>
        {remove !== null && !notebook[remove]?.corrected ? 'You have not answered this question correctly since your last mistake. ' : ''}
        It will be removed from the review list. Your overall answer history and analytics are kept.
      </Modal>
    </div>
  );
}
