import { useMemo, useState } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import SearchBar from '../../components/layout/SearchBar';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useRealtime } from '../../hooks/useRealtime';
import { fetchAuditLogs } from '../../services/audit';
import { formatDateTime } from '../../utils/format';

const ENTITY_TYPES = ['report', 'category', 'user'];

function summarize(details) {
  if (!details || typeof details !== 'object') return '';
  return Object.entries(details).filter(([, v]) => v !== null && v !== '').map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' · ');
}

export default function AdminAuditLogs() {
  const q = useAsyncData(() => fetchAuditLogs(300), []);
  useRealtime(['audit_logs'], () => q.reload(true));
  const [search, setSearch] = useState('');
  const [entity, setEntity] = useState('All');

  const logs = useMemo(() => q.data || [], [q.data]);
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (entity !== 'All' && l.entity_type !== entity) return false;
      if (!s) return true;
      return [l.action, l.user?.full_name, l.entity_id, summarize(l.details)].filter(Boolean).join(' ').toLowerCase().includes(s);
    });
  }, [logs, search, entity]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Audit logs</h3>
            <p className="text-xs text-slate-400 mt-0.5">{q.loading ? 'Loading…' : `Showing ${filtered.length} of the latest ${logs.length} events`}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => q.reload()}><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1"><SearchBar value={search} onChange={setSearch} placeholder="Search action, user, details…" /></div>
          <select value={entity} onChange={(e) => setEntity(e.target.value)} aria-label="Filter by entity" className="bg-slate-50 text-slate-600 text-xs font-medium border border-slate-200 rounded-xl px-3 py-2 outline-none">
            <option value="All">All entities</option>
            {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      {q.loading ? <ListSkeleton rows={5} /> : q.error ? <ErrorState message={q.error} onRetry={q.reload} /> :
        !filtered.length ? <EmptyState icon={ScrollText} title="No audit events" description="Actions such as sign-ins, assignments and status changes are recorded here." /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[640px]">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-100">
                <th className="py-2 pr-4 font-medium">When</th><th className="py-2 pr-4 font-medium">User</th>
                <th className="py-2 pr-4 font-medium">Action</th><th className="py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id} className="border-b border-slate-50 align-top">
                  <td className="py-2.5 pr-4 whitespace-nowrap text-slate-500">{formatDateTime(l.created_at)}</td>
                  <td className="py-2.5 pr-4"><p className="font-medium text-slate-700">{l.user?.full_name || 'Unknown'}</p><p className="text-slate-400">{l.user?.role}</p></td>
                  <td className="py-2.5 pr-4"><span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{l.action}</span></td>
                  <td className="py-2.5 text-slate-500">{summarize(l.details) || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
