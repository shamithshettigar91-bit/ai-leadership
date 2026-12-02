import { BookOpen, Timer } from 'lucide-react';
import type { QuizMode } from '../types';
import { Segmented } from './ui';

export function ModeSettings({ mode, setMode, minutes, setMinutes }: { mode: QuizMode; setMode: (m: QuizMode) => void; minutes: number; setMinutes: (n: number) => void }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'practice', label: <span className="flex items-center gap-1.5"><BookOpen size={15} />Practice</span> },
        { value: 'exam', label: <span className="flex items-center gap-1.5"><Timer size={15} />Exam</span> },
      ]} />
      {mode === 'exam' && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Timer
          <input type="number" min={1} max={600} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(600, Number(e.target.value) || 1)))} className="input w-20 py-1.5" />
          minutes
        </label>
      )}
    </div>
  );
}

export const modeHint = (mode: QuizMode) =>
  mode === 'practice'
    ? 'Practice Mode: submit each answer to see instantly whether it is right; mistakes go to your Wrong Answer Notebook.'
    : 'Exam Mode: timed, no feedback until you submit the whole test; auto-submits when time runs out.';
