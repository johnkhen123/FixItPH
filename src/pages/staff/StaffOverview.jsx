import { useNavigate, useOutletContext } from 'react-router-dom';
import { ChevronRight, CircleCheck, ClipboardList, Clock, Wrench } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import WorkOrderListView from '../../components/workorders/WorkOrderListView';
import { useAuth } from '../../context/AuthContext';
import { greeting, isOverdue } from '../../utils/format';
import { PRIORITY_RANK } from '../../utils/constants';

export default function StaffOverview() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const ctx = useOutletContext();
  const { orders, loading } = ctx;

  const pending = orders.filter((o) => o.status === 'Pending').length;
  const inProgress = orders.filter((o) => o.status === 'In Progress').length;
  const resolved = orders.filter((o) => o.status === 'Resolved').length;
  const overdue = orders.filter((o) => isOverdue(o.due_date, o.status)).length;

  const upNext = orders
    .filter((o) => o.status !== 'Resolved')
    .sort((a, b) =>
      (isOverdue(b.due_date, b.status) - isOverdue(a.due_date, a.status)) ||
      (PRIORITY_RANK[a.report?.priority] - PRIORITY_RANK[b.report?.priority]) ||
      new Date(a.assigned_at) - new Date(b.assigned_at))
    .slice(0, 5);

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Maintenance Portal</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{greeting()}, {(user.full_name || '').split(' ')[0]}.</h2>
        <p className="text-sm text-slate-500 mt-1">Here's what needs your attention today.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard loading={loading} label="Assigned to me" value={orders.length} hint={`${overdue} overdue`} icon={ClipboardList} tone="blue" />
        <StatCard loading={loading} label="To start" value={pending} hint="Waiting on you" icon={Clock} tone="amber" />
        <StatCard loading={loading} label="In progress" value={inProgress} hint="Currently working" icon={Wrench} tone="purple" />
        <StatCard loading={loading} label="Resolved" value={resolved} hint="Completed jobs" icon={CircleCheck} tone="emerald" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Up next</h3>
            <p className="text-xs text-slate-400 mt-0.5">Overdue and highest priority first</p>
          </div>
          <button onClick={() => navigate('/staff/orders')} className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            All work orders <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <WorkOrderListView {...ctx} orders={upNext} emptyTitle="You're all caught up" emptyDescription="No active work orders are assigned to you." />
      </div>
    </>
  );
}
