import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-[var(--shadow-pop)]">
      <div className="mb-1 font-medium text-fg">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2 text-muted">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
          {p.name}: <span className="font-medium tabular-nums text-fg">{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

/** TrendChart — smooth gradient area chart for score trends. */
export function TrendChart({ data, xKey = 'label', series, height = 220, suffix = '', domain = [0, 100] }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.25} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} domain={domain} width={48} />
        <Tooltip content={<ChartTooltip suffix={suffix} />} cursor={{ stroke: 'var(--line-strong)', strokeDasharray: 4 }} />
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2}
            fill={`url(#grad-${s.key})`}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--surface)' }}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** SkillRadar — current vs target skill profile. */
export function SkillRadar({ data, height = 280, currentKey = 'current', targetKey = 'target' }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="var(--line)" />
        <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--fg-muted)', fontSize: 12 }} />
        <Tooltip content={<ChartTooltip />} />
        <Radar name="Target" dataKey={targetKey} stroke="var(--fg-subtle)" fill="var(--fg-subtle)" fillOpacity={0.06} strokeDasharray="4 4" />
        <Radar name="You" dataKey={currentKey} stroke="var(--brand)" fill="var(--brand)" fillOpacity={0.22} strokeWidth={2} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** ActivityBars — compact bar chart (e.g. weekly learning minutes). */
export function ActivityBars({ data, xKey = 'label', yKey = 'value', height = 120, color = 'var(--brand)', suffix = '' }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={6} />
        <Tooltip content={<ChartTooltip suffix={suffix} />} cursor={{ fill: 'var(--surface-2)' }} />
        <Bar dataKey={yKey} name="Time" fill={color} radius={[4, 4, 4, 4]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Sparkline — tiny inline trend, no axes. */
export function Sparkline({ data, color = 'var(--brand)', height = 36, width = 96 }) {
  const values = data.map((d) => (typeof d === 'number' ? d : d.value));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * width},${height - ((v - min) / (max - min || 1)) * (height - 4) - 2}`)
    .join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
