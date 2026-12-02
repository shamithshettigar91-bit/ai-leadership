import { CircleCheck, CircleX, ChevronLeft, ChevronRight, Clock, Eraser, Flag, Grid3x3, LogOut, Send, Check } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cx, MetaChips, Modal } from '../components/ui';
import { BLOOM_LABEL, displayedCorrectIndex, getQuestion } from '../lib/questionBank';
import { formatClock, isCorrect, navStatus, remainingSeconds, sessionCounts, type NavStatus } from '../lib/quiz';
import { navigate } from '../router';
import { useStore } from '../store/useStore';
import { LETTERS, type QuizSession } from '../types';

const STATUS_STYLE: Record<NavStatus, string> = {
  'not-visited': 'bg-white text-slate-500 border-slate-300',
  'not-answered': 'bg-orange-50 text-orange-700 border-orange-300',
  answered: 'bg-blue-600 text-white border-blue-600',
  marked: 'bg-violet-100 text-violet-700 border-violet-400',
  'answered-marked': 'bg-violet-600 text-white border-violet-600',
  correct: 'bg-emerald-500 text-white border-emerald-500',
  incorrect: 'bg-red-500 text-white border-red-500',
};

function Legend({ practice }: { practice: boolean }) {
  const items: [NavStatus, string][] = practice
    ? [['not-visited', 'Not visited'], ['not-answered', 'Not answered'], ['correct', 'Correct'], ['incorrect', 'Incorrect'], ['marked', 'Marked for review']]
    : [['not-visited', 'Not visited'], ['not-answered', 'Not answered'], ['answered', 'Answered'], ['marked', 'Marked for review'], ['answered-marked', 'Answered & marked']];
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
      {items.map(([s, l]) => <span key={s} className="flex items-center gap-1.5"><span className={cx('h-3.5 w-3.5 rounded border', STATUS_STYLE[s])} />{l}</span>)}
    </div>
  );
}

function NavGrid({ s, onPick }: { s: QuizSession; onPick: (i: number) => void }) {
  const c = sessionCounts(s);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-blue-50 py-2"><p className="text-lg font-bold text-blue-700 tabular-nums">{c.answered}</p><p className="text-[10px] font-semibold uppercase text-blue-700/70">Answered</p></div>
        <div className="rounded-lg bg-orange-50 py-2"><p className="text-lg font-bold text-orange-700 tabular-nums">{c.unanswered}</p><p className="text-[10px] font-semibold uppercase text-orange-700/70">Unanswered</p></div>
        <div className="rounded-lg bg-violet-50 py-2"><p className="text-lg font-bold text-violet-700 tabular-nums">{c.marked}</p><p className="text-[10px] font-semibold uppercase text-violet-700/70">Marked</p></div>
      </div>
      <Legend practice={s.config.mode === 'practice'} />
      <div className="grid max-h-[46vh] grid-cols-6 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-8 lg:grid-cols-6">
        {s.items.map((it, i) => (
          <button key={it.qid} onClick={() => onPick(i)} aria-label={`Question ${i + 1}`}
            className={cx('h-9 rounded-md border text-xs font-semibold tabular-nums transition', STATUS_STYLE[navStatus(s, it.qid)], i === s.current && 'ring-2 ring-navy-900 ring-offset-1')}>
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

export function QuizPage() {
  const s = useStore((st) => st.active);
  const { select, clearSelection, toggleMark, goTo, checkAnswer, abandonQuiz } = useStore.getState();
  const [confirm, setConfirm] = useState(false);
  const [exit, setExit] = useState(false);
  const [showNav, setShowNav] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(() => (s ? remainingSeconds(s) : null));
  const submitted = useRef(false);

  const submit = useCallback((auto = false) => {
    if (submitted.current) return;
    submitted.current = true;
    const r = useStore.getState().finishQuiz(auto);
    if (r) navigate(`/result/${r.id}`);
  }, []);

  // Exam countdown — based on an absolute deadline, so it survives refreshes.
  useEffect(() => {
    if (!s?.endsAt) return;
    const tick = () => {
      const cur = useStore.getState().active;
      if (!cur) return;
      const r = remainingSeconds(cur);
      setRemaining(r);
      if (r === 0) submit(true);
    };
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [s?.id, s?.endsAt, submit]);

  const item = s?.items[s.current];
  const q = item ? getQuestion(item.qid) : null;
  const practice = s?.config.mode === 'practice';
  const checked = !!(s && item && s.checked[item.qid]);
  const selected = s && item ? s.answers[item.qid] : undefined;
  const isLast = !!s && s.current === s.items.length - 1;

  // Keyboard shortcuts: 1–4 / A–D select, ←/→ navigate, Enter submits answer (practice).
  useEffect(() => {
    if (!s || !item) return;
    const onKey = (e: KeyboardEvent) => {
      if (confirm || exit || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).tagName === 'INPUT') return;
      const k = e.key.toUpperCase();
      const idx = ['1', '2', '3', '4'].indexOf(k) >= 0 ? ['1', '2', '3', '4'].indexOf(k) : LETTERS.indexOf(k as never);
      if (idx >= 0 && k.length === 1) { select(item.optionOrder[idx]); e.preventDefault(); }
      else if (e.key === 'ArrowRight') goTo(s.current + 1);
      else if (e.key === 'ArrowLeft') goTo(s.current - 1);
      else if (e.key === 'Enter' && practice && !checked && selected) checkAnswer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s, item, practice, checked, selected, confirm, exit, select, goTo, checkAnswer]);

  if (!s || !item || !q) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <div className="card max-w-sm p-8 text-center">
          <p className="font-semibold text-navy-900">No quiz in progress</p>
          <p className="mt-1 text-sm text-slate-500">Choose a practice mode to start.</p>
          <a href="#/" className="btn-primary mt-5">Go to dashboard</a>
        </div>
      </div>
    );
  }

  const counts = sessionCounts(s);
  const correctIdx = displayedCorrectIndex(q, item.optionOrder);
  const wasCorrect = checked && isCorrect(q.id, selected);
  const lowTime = remaining !== null && remaining <= 60;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className={cx('chip', practice ? 'bg-emerald-50 text-emerald-700' : 'bg-navy-800 text-white')}>{practice ? 'Practice Mode' : 'Exam Mode'}</span>
              <p className="truncate text-sm font-bold text-navy-900">{s.config.title}</p>
            </div>
            <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">{s.config.subtitle} · {counts.answered}/{counts.total} {practice ? 'submitted' : 'answered'}</p>
          </div>
          {remaining !== null && (
            <div className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-sm font-bold tabular-nums', lowTime ? 'animate-pulse bg-red-50 text-red-600' : 'bg-slate-100 text-navy-900')} aria-live="polite">
              <Clock size={15} />{formatClock(remaining)}
            </div>
          )}
          <button className="btn-ghost px-2.5 lg:hidden" onClick={() => setShowNav(true)} aria-label="Question palette"><Grid3x3 size={18} /></button>
          <button className="btn-primary hidden sm:inline-flex" onClick={() => setConfirm(true)}><Send size={15} />{practice ? 'Finish' : 'Submit test'}</button>
          <button className="btn-ghost px-2.5" onClick={() => setExit(true)} aria-label="Exit quiz"><LogOut size={18} /></button>
        </div>
        <div className="h-1 bg-slate-100"><div className="h-full bg-blue-600 transition-all" style={{ width: `${((s.current + 1) / s.items.length) * 100}%` }} /></div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
        <div key={item.qid} className="animate-fade-in">
          <div className="card p-5 sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-500">Question <span className="text-navy-900">{s.current + 1}</span> of {s.items.length}</p>
              <MetaChips module={q.module} co={q.courseOutcome} bloom={BLOOM_LABEL[q.bloomsLevel]} />
            </div>
            <h2 className="text-lg font-semibold leading-relaxed text-navy-950 sm:text-xl">{q.question}</h2>
            {s.marked[q.id] && <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-700"><Flag size={12} />Marked for review</p>}

            <div className="mt-6 space-y-3" role="radiogroup" aria-label="Options">
              {item.optionOrder.map((orig, i) => {
                const isSel = selected === orig;
                const showCorrect = checked && i === correctIdx;
                const showWrong = checked && isSel && i !== correctIdx;
                return (
                  <button key={orig} role="radio" aria-checked={isSel} disabled={checked} onClick={() => select(orig)}
                    className={cx('group flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition',
                      showCorrect ? 'border-emerald-500 bg-emerald-50' : showWrong ? 'border-red-500 bg-red-50' : isSel ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
                      checked && !showCorrect && !showWrong && 'opacity-60')}>
                    <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold',
                      showCorrect ? 'bg-emerald-500 text-white' : showWrong ? 'bg-red-500 text-white' : isSel ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200')}>
                      {LETTERS[i]}
                    </span>
                    <span className="flex-1 pt-0.5 text-[15px] leading-relaxed text-slate-800">{q.options[orig]}</span>
                    {showCorrect && <CircleCheck className="mt-0.5 shrink-0 text-emerald-600" size={20} />}
                    {showWrong && <CircleX className="mt-0.5 shrink-0 text-red-600" size={20} />}
                  </button>
                );
              })}
            </div>

            {checked && (
              <div className={cx('mt-5 animate-fade-in rounded-xl border p-4', wasCorrect ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50')} role="status">
                <p className={cx('flex items-center gap-2 font-bold', wasCorrect ? 'text-emerald-700' : 'text-red-700')}>
                  {wasCorrect ? <><CircleCheck size={18} />Correct! Well done.</> : <><CircleX size={18} />Incorrect</>}
                </p>
                {!wasCorrect && selected && <p className="mt-2 text-sm text-slate-700"><span className="font-semibold">Your answer:</span> {LETTERS[item.optionOrder.indexOf(selected)]}. {q.options[selected]}</p>}
                <p className="mt-1 text-sm text-slate-700"><span className="font-semibold">Correct answer:</span> {LETTERS[correctIdx]}. {q.correctAnswer}</p>
                {!wasCorrect && <p className="mt-2 text-xs text-red-700/80">Added to your Wrong Answer Notebook.</p>}
                <p className="mt-2 text-[11px] text-slate-500">Answer key from the course question bank.</p>
                {q.explanation && <p className="mt-2 text-sm text-slate-600"><span className="chip mr-1 bg-amber-100 text-amber-800">AI-generated explanation{q.explanation.reviewed ? ' · reviewed' : ''}</span>{q.explanation.text}</p>}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button className="btn-secondary" disabled={s.current === 0} onClick={() => goTo(s.current - 1)}><ChevronLeft size={16} />Previous</button>
            <button className={cx('btn-secondary', s.marked[q.id] && 'border-violet-400 bg-violet-50 text-violet-700 hover:bg-violet-100')} onClick={toggleMark}><Flag size={15} />{s.marked[q.id] ? 'Unmark' : 'Mark for review'}</button>
            <button className="btn-secondary" disabled={!selected || checked} onClick={clearSelection}><Eraser size={15} />Clear selection</button>
            <div className="ml-auto flex gap-2">
              {practice && !checked && <button className="btn-blue" disabled={!selected} onClick={checkAnswer}><Check size={16} />Submit answer</button>}
              {(!practice || checked) && !isLast && <button className="btn-primary" onClick={() => goTo(s.current + 1)}>{practice ? 'Next question' : 'Next'}<ChevronRight size={16} /></button>}
              {practice && !checked && !isLast && <button className="btn-ghost" onClick={() => goTo(s.current + 1)}>Skip<ChevronRight size={16} /></button>}
              {isLast && (!practice || checked) && <button className="btn-primary" onClick={() => setConfirm(true)}><Send size={15} />{practice ? 'Finish quiz' : 'Submit test'}</button>}
            </div>
          </div>
          <p className="mt-3 hidden text-xs text-slate-400 sm:block">Shortcuts: 1–4 or A–D to choose · ← → to move{practice ? ' · Enter to submit answer' : ''}</p>
          <button className="btn-primary mt-4 w-full sm:hidden" onClick={() => setConfirm(true)}><Send size={15} />{practice ? 'Finish quiz' : 'Submit test'}</button>
        </div>

        <aside className="hidden lg:block">
          <div className="card sticky top-24 p-4"><p className="label mb-3">Question palette</p><NavGrid s={s} onPick={goTo} /></div>
        </aside>
      </div>

      {showNav && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setShowNav(false)}>
          <div className="absolute inset-0 bg-slate-900/40" />
          <div className="absolute inset-x-0 bottom-0 animate-fade-in rounded-t-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <p className="label mb-3">Question palette</p>
            <NavGrid s={s} onPick={(i) => { goTo(i); setShowNav(false); }} />
          </div>
        </div>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title={practice ? 'Finish this practice quiz?' : 'Submit your test?'}
        footer={<><button className="btn-secondary" onClick={() => setConfirm(false)}>Keep going</button><button className="btn-primary" onClick={() => submit(false)}>{practice ? 'Finish & see results' : 'Submit test'}</button></>}>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-blue-50 p-3"><p className="text-xl font-bold text-blue-700">{counts.answered}</p><p className="text-xs text-blue-700/80">{practice ? 'Submitted' : 'Answered'}</p></div>
          <div className="rounded-lg bg-orange-50 p-3"><p className="text-xl font-bold text-orange-700">{counts.unanswered}</p><p className="text-xs text-orange-700/80">Unanswered</p></div>
          <div className="rounded-lg bg-violet-50 p-3"><p className="text-xl font-bold text-violet-700">{counts.marked}</p><p className="text-xs text-violet-700/80">Marked</p></div>
        </div>
        {counts.unanswered > 0 && <p className="mt-3">{counts.unanswered} question{counts.unanswered === 1 ? '' : 's'} will be scored as unanswered.{practice ? ' In Practice Mode, a selected option only counts once you press Submit answer.' : ''}</p>}
        {!practice && <p className="mt-2">You cannot change answers after submitting.</p>}
      </Modal>

      <Modal open={exit} onClose={() => setExit(false)} title="Leave this quiz?"
        footer={<>
          <button className="btn-secondary" onClick={() => { setExit(false); navigate('/'); }}>Save &amp; exit</button>
          <button className="btn-danger" onClick={() => { abandonQuiz(); setExit(false); navigate('/'); }}>Discard attempt</button>
        </>}>
        <p><b>Save &amp; exit</b> keeps your place and answers; resume it any time from the dashboard{s.endsAt ? ' — the exam timer keeps running' : ''}.</p>
        <p className="mt-2"><b>Discard</b> throws this attempt away. {practice ? 'Answers you already submitted stay in your progress.' : 'Nothing from it will be scored.'}</p>
      </Modal>
    </div>
  );
}

