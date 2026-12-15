import { Bar, BarChart, Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { CATEGORIES } from '../constants';
import { levelScore, norm } from '../lib/skills';
import { AIBadge } from './ui';

const PRIMARY = '#0056D2';
const PRIMARY_DARK = '#003E9C';
const ACCENT = '#FF7A59';

/**
 * Radar of the user's teach-vs-learn profile across categories, plus a bar chart of
 * how many students want each skill the user teaches. Without a user, shows platform supply vs demand.
 */
export default function SkillGraph({ user, students }) {
  let radar, bars, title, barTitle, legend;
  if (user) {
    title = `${user.name.split(' ')[0]}'s skill graph`;
    legend = ['Can teach (level)', 'Wants to learn'];
    radar = CATEGORIES.map((c) => ({
      category: c,
      a: Math.max(0, ...user.offeredSkills.filter((s) => s.category === c).map((s) => levelScore(s.level))),
      b: user.desiredSkills.some((s) => s.category === c) ? 3 : 0,
    }));
    barTitle = 'Students who want your skills';
    bars = user.offeredSkills.map((s) => ({
      name: s.name,
      value: students.filter((o) => o.id !== user.id && o.desiredSkills.some((d) => norm(d.name) === norm(s.name))).length,
    }));
  } else {
    title = 'Platform skill graph';
    legend = ['Skills offered', 'Skills wanted'];
    radar = CATEGORIES.map((c) => ({
      category: c,
      a: students.reduce((n, s) => n + s.offeredSkills.filter((k) => k.category === c).length, 0),
      b: students.reduce((n, s) => n + s.desiredSkills.filter((k) => k.category === c).length, 0),
    }));
    barTitle = 'Most wanted skills';
    const counts = new Map();
    students.forEach((s) => s.desiredSkills.forEach((d) => counts.set(d.name, (counts.get(d.name) || 0) + 1)));
    bars = [...counts].map(([name, value]) => ({ name, value })).sort((x, y) => y.value - x.value);
  }
  bars = bars.slice(0, 5);

  return (
    <div className="card w-full p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Skill insights</div>
          <h3 className="font-heading text-base">{title}</h3>
        </div>
        <AIBadge />
      </div>
      <div className="h-56 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radar} outerRadius="72%">
            <PolarGrid stroke="#E6E9F0" />
            <PolarAngleAxis dataKey="category" tick={{ fontSize: 10, fill: '#5B6478' }} />
            <Radar name={legend[0]} dataKey="a" stroke={PRIMARY} fill={PRIMARY} fillOpacity={0.35} />
            <Radar name={legend[1]} dataKey="b" stroke={ACCENT} fill={ACCENT} fillOpacity={0.2} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E6E9F0', fontSize: 12 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 rounded-xl bg-page p-3">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink"><TrendingUp size={18} className="text-success" /> {barTitle}</div>
        {bars.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted">Add skills to your profile to see demand.</p>
        ) : (
          <div className="h-28">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bars} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PRIMARY} />
                    <stop offset="100%" stopColor={PRIMARY_DARK} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#5B6478' }} interval={0} tickFormatter={(v) => (v.length > 12 ? `${v.slice(0, 11)}…` : v)} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: '#5B6478' }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#E8F0FF' }} contentStyle={{ borderRadius: 12, border: '1px solid #E6E9F0', fontSize: 12 }} formatter={(v) => [v, 'students']} />
                <Bar dataKey="value" fill="url(#barGrad)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
