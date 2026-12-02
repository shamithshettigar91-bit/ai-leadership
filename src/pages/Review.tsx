import { ArrowLeft, CircleCheck, CircleDashed, CircleX, Eye, Flag } from 'lucide-react';
import { useState } from 'react';
import { cx, EmptyState, MetaChips, PageHeader, Segmented } from '../components/ui';
import { BLOOM_LABEL, displayedCorrectIndex, getQuestion } from '../lib/questionBank';
import { useStore } from '../store/useStore';
import { LETTERS } from '../types';

type F = 'all' | 'correct' | 'incorrect' | 'unanswered' | 'marked';

export function ReviewPage({ id }: { id?: string }) {
  const r = useStore((s) => s.results.find((x) => x.id === id));
  const [f, setF] = useState<F>('all');
  if (!r) return <EmptyState icon={<Eye />} title="Nothing to review" text="This result is no longer available." action={<a href="#/" className="btn-primary">Dashboard</a>} />;

  const rows = r.items.map((it, i) => ({ it, n: i + 1 })).filter(({ it }) =>
    f === 'all' || (f === 'correct' && it.correct) || (f === 'incorrect' && it.selected && !it.correct) || (f === 'unanswered' && !it.selected) || (f === 'marked' && it.marked));

  return (
    <div className="animate-fade-in">
      <PageHeader icon={<Eye size={20} />} title="Review answers" subtitle={`${r.config.title} · ${r.correct} correct, ${r.incorrect} incorrect, ${r.unanswered} unanswered`}
        actions={<a href={`#/result/${r.id}`} className="btn-secondary"><ArrowLeft size={16} />Back to result</a>} />
      <div className="mb-5 overflow-x-auto">
        <Segmented value={f} onChange={setF} options={[
          { value: 'all', label: `All (${r.total})` }, { value: 'correct', label: `Correct (${r.correct})` },
          { value: 'incorrect', label: `Incorrect (${r.incorrect})` }, { value: 'unanswered', label: `Unanswered (${r.unanswered})` },
          { value: 'marked', label: `Marked (${r.items.filter((i) => i.marked).length})` },
        ]} />
      </div>
      {rows.length === 0 && <EmptyState icon={<Eye />} title="No questions in this filter" text="Choose another filter above." />}
      <div className="space-y-4">
        {rows.map(({ it, n }) => {
          const q = getQuestion(it.qid);
          const ci = displayedCorrectIndex(q, it.optionOrder);
          const si = it.selected ? it.optionOrder.indexOf(it.selected) : -1;
          const status = !it.selected ? 'unanswered' : it.correct ? 'correct' : 'incorrect';
          return (
            <article key={it.qid} className={cx('card border-l-4 p-5', status === 'correct' ? 'border-l-emerald-500' : status === 'incorrect' ? 'border-l-red-500' : 'border-l-slate-300')}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-slate-500">Q{n}</span>
                  <span className="text-xs text-slate-400">ID {q.id}</span>
                  {status === 'correct' && <span className="chip bg-emerald-50 text-emerald-700"><CircleCheck size={12} />Correct</span>}
                  {status === 'incorrect' && <span className="chip bg-red-50 text-red-700"><CircleX size={12} />Incorrect</span>}
                  {status === 'unanswered' && <span className="chip bg-slate-100 text-slate-600"><CircleDashed size={12} />Unanswered</span>}
                  {it.marked && <span className="chip bg-violet-50 text-violet-700"><Flag size={12} />Marked</span>}
                </div>
                <MetaChips module={q.module} co={q.courseOutcome} bloom={BLOOM_LABEL[q.bloomsLevel]} />
              </div>
              <h3 className="font-semibold leading-relaxed text-navy-950">{q.question}</h3>
              <ul className="mt-3 space-y-1.5">
                {it.optionOrder.map((L, i) => (
                  <li key={L} className={cx('flex gap-2 rounded-lg px-3 py-2 text-sm', i === ci ? 'bg-emerald-50 text-emerald-900' : i === si ? 'bg-red-50 text-red-900' : 'text-slate-600')}>
                    <span className="font-bold">{LETTERS[i]}.</span><span className="flex-1">{q.options[L]}</span>
                    {i === ci && <span className="shrink-0 text-xs font-semibold text-emerald-700">Correct answer</span>}
                    {i === si && i !== ci && <span className="shrink-0 text-xs font-semibold text-red-700">Your answer</span>}
                    {i === si && i === ci && <span className="shrink-0 text-xs font-semibold text-emerald-700">· Your answer</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-slate-600"><b>Your answer:</b> {si >= 0 ? `${LETTERS[si]}. ${q.options[it.selected!]}` : 'Not answered'} <span className="mx-2 text-slate-300">|</span> <b>Correct:</b> {LETTERS[ci]}. {q.correctAnswer}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
