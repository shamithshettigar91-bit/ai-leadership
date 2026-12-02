import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const AXIS = { fontSize: 11, fill: '#64748b' };
const GRID = '#eef2f7';

const tipStyle = { contentStyle: { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 12px rgba(15,23,42,.08)' }, cursor: { fill: 'rgba(148,163,184,.12)' } };

/** Accuracy per bucket — one hue; bars are coloured by band and the value is in the tooltip. */
export function AccuracyBars({ data, height = 240 }: { data: { name: string; accuracy: number | null; answered: number }[]; height?: number }) {
  const rows = data.map((d) => ({ ...d, value: d.accuracy ?? 0 }));
  const color = (a: number | null) => (a === null ? '#cbd5e1' : a >= 75 ? '#10b981' : a >= 50 ? '#f59e0b' : '#ef4444');
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} interval={0} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
        <Tooltip {...tipStyle} formatter={(_v, _n, p) => [p.payload.accuracy === null ? 'No attempts yet' : `${p.payload.accuracy}% (${p.payload.answered} answers)`, 'Accuracy']} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={44}>
          {rows.map((r) => <Cell key={r.name} fill={color(r.accuracy)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Correct vs incorrect answers per bucket, stacked, with a 2px surface gap between segments. */
export function CorrectIncorrectBars({ data, height = 260 }: { data: { name: string; correct: number; incorrect: number }[]; height?: number }) {
  return (
    <div>
      <div className="mb-2 flex gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Correct</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-500" />Incorrect</span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} interval={0} />
          <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
          <Tooltip {...tipStyle} />
          <Bar dataKey="correct" name="Correct" stackId="a" fill="#10b981" stroke="#fff" strokeWidth={2} maxBarSize={44} />
          <Bar dataKey="incorrect" name="Incorrect" stackId="a" fill="#ef4444" stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreTrend({ data, height = 220 }: { data: { name: string; score: number; title: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
        <Tooltip contentStyle={tipStyle.contentStyle} formatter={(v, _n, p) => [`${v}%`, p.payload.title]} labelFormatter={(l) => `Quiz ${l}`} />
        <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} dot={{ r: 4, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Correct / incorrect / unanswered split as one segmented bar with labels (not colour alone). */
export function SplitBar({ correct, incorrect, unanswered }: { correct: number; incorrect: number; unanswered: number }) {
  const t = correct + incorrect + unanswered || 1;
  const segs = [
    { k: 'Correct', v: correct, c: 'bg-emerald-500' },
    { k: 'Incorrect', v: incorrect, c: 'bg-red-500' },
    { k: 'Unanswered', v: unanswered, c: 'bg-slate-300' },
  ];
  return (
    <div>
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-full">
        {segs.filter((s) => s.v > 0).map((s) => <div key={s.k} className={s.c} style={{ width: `${(s.v / t) * 100}%` }} title={`${s.k}: ${s.v}`} />)}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {segs.map((s) => <span key={s.k} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${s.c}`} />{s.k} {s.v} ({Math.round((s.v / t) * 100)}%)</span>)}
      </div>
    </div>
  );
}
