import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { navigate } from '../router';
import { useStore } from '../store/useStore';
import type { QuizConfig } from '../types';
import { Modal } from './ui';

const Ctx = createContext<(c: QuizConfig) => void>(() => {});
export const useLaunch = () => useContext(Ctx);

/** Starts a quiz; if one is already in progress, asks before discarding it. */
export function LaunchProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<QuizConfig | null>(null);
  const start = (c: QuizConfig) => { useStore.getState().startQuiz(c); navigate('/quiz'); };
  const launch = useCallback((c: QuizConfig) => {
    if (useStore.getState().active) setPending(c); else start(c);
  }, []);
  const active = useStore((s) => s.active);
  return (
    <Ctx.Provider value={launch}>
      {children}
      <Modal open={!!pending} onClose={() => setPending(null)} title="A quiz is already in progress"
        footer={<>
          <button className="btn-secondary" onClick={() => { setPending(null); navigate('/quiz'); }}>Resume current quiz</button>
          <button className="btn-danger" onClick={() => { const c = pending!; setPending(null); start(c); }}>Discard and start new</button>
        </>}>
        You have an unfinished quiz{active ? <> — <b>{active.config.title}</b></> : ''}. Starting a new one will discard its unsaved answers. Answers already submitted in Practice Mode stay recorded.
      </Modal>
    </Ctx.Provider>
  );
}
