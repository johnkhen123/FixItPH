import { useMemo } from 'react';
import { Angry, Heart, Laugh, ThumbsUp } from 'lucide-react';
import { useReactions } from '../../context/ReactionsContext';
import { formatWhen } from '../../utils/format';

const META = [
  { key: 'like', label: 'Like', Icon: ThumbsUp, tone: 'border-blue-100 bg-blue-50 text-blue-700' },
  { key: 'heart', label: 'Heart', Icon: Heart, tone: 'border-rose-100 bg-rose-50 text-rose-700' },
  { key: 'wow', label: 'Wow', Icon: Laugh, tone: 'border-amber-100 bg-amber-50 text-amber-700' },
  { key: 'angry', label: 'Angry', Icon: Angry, tone: 'border-red-100 bg-red-50 text-red-700' },
];

const EMPTY = { like: 0, heart: 0, wow: 0, angry: 0, total: 0 };
const praiseOf = (t) => t.like + t.heart + t.wow;

function Totals({ totals }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {META.map(({ key, label, Icon, tone }) => (
        <div key={key} className={`rounded-xl border px-3 py-2.5 min-w-0 ${tone}`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </div>
          <p className="text-xl font-bold mt-0.5 tabular-nums">{totals[key]}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * Admin view of community reactions on resolved reports.
 * `compact` renders just the four totals (Work orders header); the full view also
 * breaks the numbers down per staff member and highlights angry reactions.
 */
export default function ReactionSummary({ reports = [], compact = false }) {
  const { counts, error } = useReactions();

  const data = useMemo(() => {
    const totals = { ...EMPTY };
    const staffMap = new Map();
    const praised = [];
    const flagged = [];

    for (const report of reports) {
      const tally = counts.get(report.id);
      if (!tally || !tally.total) continue;

      for (const key of Object.keys(EMPTY)) totals[key] += tally[key] || 0;

      if (praiseOf(tally) > 0) praised.push({ report, tally });
      if (tally.angry > 0) flagged.push({ report, tally });

      const name = report.work_order?.assignee?.full_name || 'Unassigned';
      const row = staffMap.get(name) || { name, resolved: 0, like: 0, heart: 0, wow: 0, angry: 0, total: 0 };
      row.resolved += 1;
      for (const key of ['like', 'heart', 'wow', 'angry', 'total']) row[key] += tally[key] || 0;
      staffMap.set(name, row);
    }

    const staff = [...staffMap.values()].sort((a, b) => b.total - a.total || b.resolved - a.resolved);
    praised.sort((a, b) => praiseOf(b.tally) - praiseOf(a.tally));
    flagged.sort((a, b) => b.tally.angry - a.tally.angry);

    return { totals, staff, praised: praised.slice(0, 3), flagged: flagged.slice(0, 3) };
  }, [reports, counts]);

  if (error) {
    return <p className="text-xs text-slate-400">Community reactions are unavailable right now.</p>;
  }

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">Community reactions:</span>
        {META.map(({ key, label, Icon, tone }) => (
          <span
            key={key}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}
            title={`${data.totals[key]} ${label} reaction${data.totals[key] === 1 ? '' : 's'} on resolved reports`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {label}
            <span className="tabular-nums">{data.totals[key]}</span>
          </span>
        ))}
        {!data.totals.total && <span className="text-xs text-slate-400">No reactions yet</span>}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Totals totals={data.totals} />
        <p className="text-xs text-slate-400 mt-2">
          {data.totals.total
            ? `${data.totals.total} reaction${data.totals.total === 1 ? '' : 's'} across ${data.staff.reduce((n, s) => n + s.resolved, 0)} resolved fixes`
            : 'Residents can react Like, Heart, Wow or Angry on resolved reports.'}
        </p>
      </div>

      {data.staff.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[520px]">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-100">
                <th className="py-2 pr-3 font-medium">Resolved by</th>
                <th className="py-2 px-3 font-medium text-right">Fixes</th>
                <th className="py-2 px-3 font-medium text-right">Like</th>
                <th className="py-2 px-3 font-medium text-right">Heart</th>
                <th className="py-2 px-3 font-medium text-right">Wow</th>
                <th className="py-2 px-3 font-medium text-right">Angry</th>
                <th className="py-2 pl-3 font-medium text-right">Praise</th>
              </tr>
            </thead>
            <tbody>
              {data.staff.map((row) => (
                <tr key={row.name} className="border-b border-slate-50">
                  <td className="py-2 pr-3 text-slate-700 font-medium break-words">{row.name}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{row.resolved}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{row.like}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{row.heart}</td>
                  <td className="py-2 px-3 text-right tabular-nums">{row.wow}</td>
                  <td className={`py-2 px-3 text-right tabular-nums ${row.angry ? 'text-red-600 font-semibold' : ''}`}>
                    {row.angry}
                  </td>
                  <td className="py-2 pl-3 text-right tabular-nums font-semibold text-emerald-600">
                    {praiseOf(row)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Most praised</p>
          {data.praised.length ? (
            <ul className="space-y-2">
              {data.praised.map(({ report, tally }) => (
                <li key={report.id} className="rounded-xl border border-slate-100 px-3 py-2 min-w-0">
                  <p className="text-xs font-mono text-slate-400">{report.report_code}</p>
                  <p className="text-sm font-semibold text-slate-800 break-words">{report.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 break-words">
                    {praiseOf(tally)} praise · {tally.angry} angry
                    {report.work_order?.assignee?.full_name ? ` · ${report.work_order.assignee.full_name}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No praise reactions yet.</p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Needs a look (Angry)</p>
          {data.flagged.length ? (
            <ul className="space-y-2">
              {data.flagged.map(({ report, tally }) => (
                <li key={report.id} className="rounded-xl border border-red-100 bg-red-50/50 px-3 py-2 min-w-0">
                  <p className="text-xs font-mono text-slate-400">{report.report_code}</p>
                  <p className="text-sm font-semibold text-slate-800 break-words">{report.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 break-words">
                    {tally.angry} angry · resolved {formatWhen(report.resolved_at || report.work_order?.completed_at)}
                    {report.work_order?.assignee?.full_name ? ` · ${report.work_order.assignee.full_name}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No angry reactions on resolved fixes.</p>
          )}
        </div>
      </div>
    </div>
  );
}
