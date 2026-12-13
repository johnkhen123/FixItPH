import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Layers, MapPin, RotateCcw } from 'lucide-react';
import ReportList from '../../components/reports/ReportList';
import ReportFilters from '../../components/reports/ReportFilters';
import ReportDetailModal from '../../components/reports/ReportDetailModal';
import { NearbyReportsAlert } from '../../components/reports/NearbyReports';
import Button from '../../components/ui/Button';
import ExportActions from '../../components/admin/ExportActions';
import PrintHeader from '../../components/admin/PrintHeader';
import { useReactions } from '../../context/ReactionsContext';
import { formatDate } from '../../utils/format';
import { groupByLocation, nearbyReports } from '../../utils/locationGrouping';
import { parseMaterials } from '../../utils/estimator';

/** Human-readable summary of the active filters, used by the print header. */
function describeFilters(filters, categories) {
  const parts = [];
  if (filters.search) parts.push(`search “${filters.search}”`);
  if (filters.status !== 'All') parts.push(`status: ${filters.status}`);
  if (filters.priority !== 'All') parts.push(`priority: ${filters.priority}`);
  if (filters.category !== 'All') {
    const name = categories.find((c) => String(c.id) === String(filters.category))?.name;
    parts.push(`category: ${name || filters.category}`);
  }
  if (filters.assignment !== 'All') parts.push(`assignment: ${filters.assignment}`);
  return parts.length ? parts.join(' • ') : 'all reports';
}

/** CSV rows mirror the filtered list on screen, including staff-only contact details. */
function reportColumns(counts) {
  const reaction = (report, key) => counts.get(report.id)?.[key] ?? 0;
  return [
    { key: 'report_code', label: 'Report ID' },
    { label: 'Category', value: (r) => r.category?.name || 'Uncategorized' },
    { key: 'title', label: 'Issue' },
    { key: 'location', label: 'Location' },
    { key: 'status', label: 'Status' },
    { key: 'priority', label: 'Priority' },
    { key: 'estimated_cost', label: 'Estimated Cost' },
    { label: 'Needed Materials', value: (r) => parseMaterials(r.needed_materials).join(', ') },
    { label: 'Reporter name', value: (r) => r.reporter_name || r.reporter?.full_name || '' },
    { key: 'contact_number', label: 'Contact number' },
    { label: 'Assigned to', value: (r) => r.work_order?.assignee?.full_name || 'Unassigned' },
    { label: 'Likes', value: (r) => reaction(r, 'like') },
    { label: 'Hearts', value: (r) => reaction(r, 'heart') },
    { label: 'Wows', value: (r) => reaction(r, 'wow') },
    { label: 'Angry', value: (r) => reaction(r, 'angry') },
    { label: 'Reactions total', value: (r) => reaction(r, 'total') },
    { key: 'created_at', label: 'Submitted' },
    { key: 'resolved_at', label: 'Resolved' },
  ];
}

export default function AdminReports() {
  const { reports, loading, error, reload, list, categories, openAssign, requestDelete, requestReopen } = useOutletContext();
  const [selectedId, setSelectedId] = useState(null);
  const [grouped, setGrouped] = useState(false);
  const { counts } = useReactions();
  const selected = reports.find((r) => r.id === selectedId);
  const clusters = grouped ? groupByLocation(list.filtered, (r) => r.location) : [];
  const exportRows = list.filtered;
  const printSubtitle = `${exportRows.length} of ${reports.length} reports • ${describeFilters(list.filters, categories)}`;

  const footer = (r) => {
    const wo = r.work_order;
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          {wo ? <>Assigned to <b className="text-slate-700">{wo.assignee?.full_name}</b>{wo.due_date && ` • due ${formatDate(wo.due_date)}`}</> : <span className="text-amber-600 font-semibold">Unassigned</span>}
        </span>
        <div className="flex flex-wrap gap-2">
          {r.status === 'Resolved' ? (
            <Button size="sm" variant="secondary" onClick={() => requestReopen(r)}>
              <RotateCcw className="w-3.5 h-3.5" /> Reopen
            </Button>
          ) : (
            <Button size="sm" onClick={() => openAssign(r)}>{wo ? 'Reassign' : 'Assign'}</Button>
          )}
          <Button size="sm" variant="ghostDanger" onClick={() => requestDelete(r)}>Delete</Button>
        </div>
      </div>
    );
  };

  const listProps = {
    reports: list.filtered,
    loading,
    error,
    onRetry: reload,
    onSelect: (r) => setSelectedId(r.id),
    showReporter: true,
    renderFooter: footer,
    skeletonRows: 4,
    emptyTitle: reports.length ? 'No reports match your filters' : 'No reports submitted yet',
    emptyDescription: reports.length ? 'Try clearing some filters.' : 'Reports from the community will appear here in real time.',
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4 print:border-0 print:shadow-none print:p-0">
        <PrintHeader title="Reports" subtitle={printSubtitle} />
        <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 print:border-slate-300">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">All reports</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {loading ? 'Loading…' : `Showing ${list.filtered.length} of ${reports.length} reports`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 self-start print:hidden">
              <ExportActions
                columns={reportColumns(counts)}
                rows={exportRows}
                filename="reports"
                noun="reports"
              />
              <button
                type="button"
                onClick={() => setGrouped((v) => !v)}
                aria-pressed={grouped}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  grouped
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
                }`}
              >
                <Layers className="w-4 h-4" />
                Group by location
              </button>
            </div>
          </div>
          <ReportFilters {...list} categories={categories} showPriority showCategory showAssignment />
        </div>

        {grouped && clusters.length ? (
          <div className="space-y-5">
            {clusters.map((cluster) => (
              <section key={cluster.key} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
                <header className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </span>
                  <h4 className="font-semibold text-slate-800 text-sm">{cluster.label}</h4>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100 rounded-full px-2 py-0.5">
                    {cluster.count} {cluster.count === 1 ? 'report' : 'reports'}
                  </span>
                  {cluster.count > 1 && (
                    <span className="text-xs text-slate-400">Same area — assign them together</span>
                  )}
                </header>
                <ReportList {...listProps} reports={cluster.items} />
              </section>
            ))}
          </div>
        ) : (
          <ReportList {...listProps} />
        )}
      </div>

      {selected && (
        <ReportDetailModal
          report={selected}
          onClose={() => setSelectedId(null)}
          onUpdated={() => reload(true)}
          footer={
            selected.status === 'Resolved' ? (
              <Button variant="secondary" onClick={() => requestReopen(selected)}>
                <RotateCcw className="w-4 h-4" /> Reopen this report
              </Button>
            ) : null
          }
          extra={
            <NearbyReportsAlert
              reports={nearbyReports(selected, reports)}
              location={selected.location}
              onOpen={(r) => setSelectedId(r.id)}
            />
          }
        />
      )}
    </>
  );
}
