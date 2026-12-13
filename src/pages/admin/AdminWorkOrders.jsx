import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import ReportFilters from '../../components/reports/ReportFilters';
import ReportDetailModal from '../../components/reports/ReportDetailModal';
import WorkOrderListView from '../../components/workorders/WorkOrderListView';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useRealtime } from '../../hooks/useRealtime';
import { useListFilters, workOrderAccessors } from '../../hooks/useListFilters';
import { fetchWorkOrders } from '../../services/workOrders';
import { workOrderToReport } from '../../services/normalize';
import SearchBar from '../../components/layout/SearchBar';
import ReactionSummary from '../../components/reports/ReactionSummary';
import ExportActions from '../../components/admin/ExportActions';
import PrintHeader from '../../components/admin/PrintHeader';
import { useReactions } from '../../context/ReactionsContext';
import { parseMaterials } from '../../utils/estimator';

/** CSV rows mirror the filtered work order list, including staff-only contact details. */
function workOrderColumns(counts) {
  return [
    { label: 'Report ID', value: (o) => o.report?.report_code || '' },
    { label: 'Issue', value: (o) => o.report?.title || '' },
    { label: 'Category', value: (o) => o.report?.category?.name || 'Uncategorized' },
    { label: 'Location', value: (o) => o.report?.location || '' },
    { key: 'status', label: 'Work order status' },
    { label: 'Priority', value: (o) => o.report?.priority || '' },
    { label: 'Estimated Cost', value: (o) => o.report?.estimated_cost || '' },
    { label: 'Needed Materials', value: (o) => parseMaterials(o.report?.needed_materials).join(', ') },
    { label: 'Assigned to', value: (o) => o.assignee?.full_name || 'Unassigned' },
    { key: 'assigned_at', label: 'Assigned at' },
    { key: 'due_date', label: 'Due date' },
    { key: 'completed_at', label: 'Completed at' },
    { label: 'Reporter name', value: (o) => o.report?.reporter_name || o.report?.reporter?.full_name || '' },
    { label: 'Contact number', value: (o) => o.report?.contact_number || '' },
    { label: 'Reactions total', value: (o) => counts.get(o.report_id)?.total ?? 0 },
  ];
}

export default function AdminWorkOrders() {
  const { staff, reports } = useOutletContext();
  const q = useAsyncData(() => fetchWorkOrders(), []);
  useRealtime(['work_orders', 'reports', 'resolution'], () => q.reload(true));

  const orders = q.data || [];
  const list = useListFilters(orders, workOrderAccessors);
  const [selectedId, setSelectedId] = useState(null);
  const { counts } = useReactions();
  const selected = orders.find((o) => o.id === selectedId);
  const exportRows = list.filtered;
  const printSubtitle = `${exportRows.length} of ${orders.length} work orders`;

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4 print:border-0 print:shadow-none print:p-0">
        <PrintHeader title="Work orders" subtitle={printSubtitle} />
        <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 print:border-slate-300">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Work orders</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {q.loading ? 'Loading…' : `Showing ${list.filtered.length} of ${orders.length} • monitoring only — staff update progress`}
              </p>
            </div>
            <div className="self-start print:hidden">
              <ExportActions
                columns={workOrderColumns(counts)}
                rows={exportRows}
                filename="work-orders"
                noun="work orders"
              />
            </div>
          </div>
          <SearchBar value={list.filters.search} onChange={(v) => list.setFilter('search', v)} placeholder="Search work orders…" />
          <ReportFilters {...list} staff={staff} showPriority showAssignee />
          <ReactionSummary reports={reports} compact />
        </div>
        <WorkOrderListView
          orders={list.filtered}
          loading={q.loading}
          error={q.error}
          reload={q.reload}
          readOnly
          showAssignee
          openDetail={(o) => setSelectedId(o.id)}
          emptyTitle={orders.length ? 'No work orders match your filters' : 'No work orders yet'}
          emptyDescription={orders.length ? 'Try clearing some filters.' : 'Assign a report to a staff member from the Reports tab.'}
        />
      </div>
      {selected && (
        <ReportDetailModal
          report={workOrderToReport(selected)}
          onClose={() => setSelectedId(null)}
          onUpdated={() => q.reload(true)}
        />
      )}
    </>
  );
}
