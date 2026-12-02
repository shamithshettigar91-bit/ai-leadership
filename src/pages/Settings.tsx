import { CircleCheck, Database, Download, RotateCcw, Settings, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Modal, PageHeader, Segmented, Toggle } from '../components/ui';
import { BANK_VALIDATION, IMPORT_REPORT, QUESTIONS } from '../lib/questionBank';
import { STORAGE_KEY } from '../lib/storage';
import { useStore } from '../store/useStore';
import type { QuizMode } from '../types';

const PENALTIES = [0, -0.25, -0.33, -0.5, -1];

export function SettingsPage() {
  const { prefs, setPrefs, resetProgress, results, stats, notebook } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(useStore.getState(), (_k, v) => (typeof v === 'function' ? undefined : v), 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ailg-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader icon={<Settings size={20} />} title="Settings & Data" subtitle="Quiz preferences, marking scheme, progress storage and question-bank validation." />

      <section className="card p-6">
        <h2 className="mb-2 font-bold text-navy-900">Quiz preferences</h2>
        <div className="flex flex-col gap-4 border-b border-slate-100 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium text-slate-700">Default mode</span>
          <Segmented value={prefs.defaultMode} onChange={(v: QuizMode) => setPrefs({ defaultMode: v })} options={[{ value: 'practice', label: 'Practice' }, { value: 'exam', label: 'Exam' }]} />
        </div>
        <div className="flex flex-col gap-2 border-b border-slate-100 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm font-medium text-slate-700">Default exam time per question</span>
          <select className="input w-auto py-1.5" value={prefs.examMinutesPerQuestion} onChange={(e) => setPrefs({ examMinutesPerQuestion: Number(e.target.value) })}>
            {[0.5, 0.75, 1, 1.5, 2].map((m) => <option key={m} value={m}>{m} min</option>)}
          </select>
        </div>
        <div className="divide-y divide-slate-100">
          <Toggle checked={prefs.shuffleQuestions} onChange={(v) => setPrefs({ shuffleQuestions: v })} label="Shuffle question order" />
          <Toggle checked={prefs.shuffleOptions} onChange={(v) => setPrefs({ shuffleOptions: v })} label="Shuffle answer options" />
          <Toggle checked={prefs.autoRemoveCorrected} onChange={(v) => setPrefs({ autoRemoveCorrected: v })} label="Auto-remove corrected questions from the notebook" hint="Off: corrected questions stay in the notebook marked 'Corrected' until you clear them." />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-bold text-navy-900">Marking scheme</h2>
        <p className="mt-1 text-sm text-slate-500">Default: +1 correct, 0 incorrect, 0 unanswered, no negative marking. Applies to quizzes started after the change.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="text-sm"><span className="label">Correct</span>
            <select className="input mt-1" value={prefs.marking.correct} onChange={(e) => setPrefs({ marking: { ...prefs.marking, correct: Number(e.target.value) } })}>{[1, 2, 4].map((v) => <option key={v} value={v}>+{v}</option>)}</select></label>
          <label className="text-sm"><span className="label">Incorrect (negative marking)</span>
            <select className="input mt-1" value={prefs.marking.incorrect} onChange={(e) => setPrefs({ marking: { ...prefs.marking, incorrect: Number(e.target.value) } })}>{PENALTIES.map((v) => <option key={v} value={v}>{v === 0 ? '0 (disabled)' : v}</option>)}</select></label>
          <label className="text-sm"><span className="label">Unanswered</span>
            <select className="input mt-1" value={prefs.marking.unanswered} disabled><option value={0}>0</option></select></label>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy-900"><Database size={18} />Your progress</h2>
        <p className="mt-1 text-sm text-slate-500">Saved in this browser (localStorage key <code className="rounded bg-slate-100 px-1">{STORAGE_KEY}</code>). It stays after closing the page but does not sync across devices.</p>
        <p className="mt-3 text-sm text-slate-700">{Object.keys(stats).length} questions attempted · {results.length} quizzes · {Object.keys(notebook).length} notebook entries</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary" onClick={exportProgress}><Download size={15} />Export progress (JSON)</button>
          <button className="btn-danger" onClick={() => setConfirm(true)}><RotateCcw size={15} />Reset progress</button>
        </div>
        {done && <p className="mt-3 flex items-center gap-1 text-sm text-emerald-700"><CircleCheck size={15} />Progress reset. The question bank is unchanged.</p>}
      </section>

      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-bold text-navy-900">
          {BANK_VALIDATION.ok && IMPORT_REPORT.valid ? <CircleCheck size={18} className="text-emerald-600" /> : <TriangleAlert size={18} className="text-red-600" />}
          Question bank validation
        </h2>
        <p className="mt-1 text-sm text-slate-500">Imported from <code className="rounded bg-slate-100 px-1">{IMPORT_REPORT.source}</code>, sheet “{IMPORT_REPORT.sheet}”. {QUESTIONS.length} questions available for practice; answer keys re-checked against the answer text when the app loads.</p>
        <div className="mt-4 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {IMPORT_REPORT.checks.map((c) => (
            <p key={c.name} className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 text-sm">
              <span className="flex items-center gap-2">{c.ok ? <CircleCheck size={14} className="text-emerald-600" /> : <TriangleAlert size={14} className="text-red-600" />}{c.name}</span>
              <span className="text-xs text-slate-500">{c.detail}</span>
            </p>
          ))}
        </div>
        {BANK_VALIDATION.errors.length > 0 && <ul className="mt-3 list-disc pl-5 text-sm text-red-700">{BANK_VALIDATION.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <p className="mt-4 text-xs text-slate-500">The workbook has no explanations, so none are shown. Correct answers always come from the workbook's answer key. This is an independent study tool and is not an official university product.</p>
      </section>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset all progress?"
        footer={<><button className="btn-secondary" onClick={() => setConfirm(false)}>Cancel</button><button className="btn-danger" onClick={() => { resetProgress(); setConfirm(false); setDone(true); }}>Yes, reset everything</button></>}>
        This permanently deletes your attempts, quiz history, results, Wrong Answer Notebook and any quiz in progress from this browser. Your preferences and the 320-question bank are not affected.
      </Modal>
    </div>
  );
}
