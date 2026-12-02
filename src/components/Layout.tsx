import { BarChart3, ClipboardCheck, GraduationCap, Layers, LayoutDashboard, Menu, NotebookPen, Settings, Shuffle, Target, Brain, X, PlayCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { navigate } from '../router';
import { useStore } from '../store/useStore';
import { cx } from './ui';

const NAV = [
  { path: '', label: 'Dashboard', icon: LayoutDashboard },
  { path: 'modules', label: 'Module Practice', icon: Layers },
  { path: 'co', label: 'Course Outcome Practice', icon: Target },
  { path: 'bloom', label: "Bloom's Level Practice", icon: Brain },
  { path: 'mixed', label: 'Mixed Quiz', icon: Shuffle },
  { path: 'mock', label: 'Full Mock Test', icon: ClipboardCheck },
  { path: 'notebook', label: 'Wrong Answer Notebook', icon: NotebookPen },
  { path: 'analytics', label: 'Performance Analytics', icon: BarChart3 },
  { path: 'settings', label: 'Settings & Data', icon: Settings },
];

function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-navy-700 text-white"><GraduationCap size={20} /></div>
      <div className="leading-tight">
        <p className={cx('font-extrabold tracking-tight text-white', compact ? 'text-[13px]' : 'text-[13.5px]')}>AI IN LEADERSHIP &amp; GOVERNANCE</p>
        <p className="text-[11px] italic text-navy-200">MCQ Practice and Assessment Portal</p>
      </div>
    </div>
  );
}

export function Layout({ route, children }: { route: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const active = useStore((s) => s.active);
  const wrong = useStore((s) => Object.values(s.notebook).filter((e) => !e.corrected).length);

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3">
      {active && (
        <button onClick={() => { navigate('/quiz'); setOpen(false); }} className="mb-3 flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-blue-500">
          <PlayCircle size={18} /> <span className="truncate">Resume: {active.config.title}</span>
        </button>
      )}
      {NAV.map(({ path, label, icon: Icon }) => {
        const on = route === path || (path === 'modules' && route === 'full');
        return (
          <a key={path} href={`#/${path}`} onClick={() => setOpen(false)}
            className={cx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              on ? 'bg-white/10 text-white' : 'text-navy-200 hover:bg-white/5 hover:text-white')}>
            <Icon size={18} className={on ? 'text-blue-300' : ''} />
            <span className="flex-1">{label}</span>
            {path === 'notebook' && wrong > 0 && <span className="rounded-full bg-red-500/90 px-2 py-0.5 text-[11px] font-bold text-white">{wrong}</span>}
          </a>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:pl-72">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-navy-900 lg:flex">
        <div className="border-b border-white/10 px-5 py-5"><Brand /></div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <p className="border-t border-white/10 px-5 py-4 text-[11px] leading-relaxed text-navy-300">Independent study tool. Not an official university product.</p>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-4 py-3 lg:hidden">
        <Brand compact />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 text-white hover:bg-white/10" aria-label="Open menu"><Menu size={22} /></button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/50" />
          <div className="absolute inset-y-0 right-0 w-72 max-w-[85%] animate-fade-in overflow-y-auto bg-navy-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end p-3"><button onClick={() => setOpen(false)} className="rounded-md p-2 text-white hover:bg-white/10" aria-label="Close menu"><X size={22} /></button></div>
            {nav}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
