import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList, HardHat, LayoutDashboard, Settings } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/layout/SearchBar';
import ReportDetailModal from '../../components/reports/ReportDetailModal';
import ResolveModal from '../../components/workorders/ResolveModal';
import NearbyTasksCard from '../../components/workorders/NearbyTasksCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useRealtime } from '../../hooks/useRealtime';
import { useListFilters, workOrderAccessors } from '../../hooks/useListFilters';
import { fetchWorkOrders, updateWorkOrderStatus } from '../../services/workOrders';
import { logAudit } from '../../services/audit';
import { workOrderToReport } from '../../services/normalize';
import { nearbyWorkOrders } from '../../utils/locationGrouping';

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const ordersQ = useAsyncData(() => fetchWorkOrders({ staffId: user.id }), [user.id]);
  useRealtime(['work_orders', 'reports', 'resolution'], () => ordersQ.reload(true));

  const list = useListFilters(ordersQ.data, workOrderAccessors);
  const [selectedId, setSelectedId] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const orders = ordersQ.data || [];
  const selected = orders.find((o) => o.id === selectedId);
  const resolving = orders.find((o) => o.id === resolvingId);
  const active = orders.filter((o) => o.status !== 'Resolved').length;

  const startWork = async (order) => {
    setBusyId(order.id);
    try {
      await updateWorkOrderStatus(order.id, 'In Progress');
      logAudit({
        userId: user.id, action: 'work_order.status_changed', entityType: 'report', entityId: order.report_id,
        details: { code: order.report?.report_code, from: 'Pending', to: 'In Progress' },
      });
      toast.success(`Started work on ${order.report?.report_code}.`);
      await ordersQ.reload(true);
    } catch (e) {
      toast.error(e.message || 'Could not update the status.');
    } finally {
      setBusyId(null);
    }
  };

  const onSearch = (v) => {
    list.setFilter('search', v);
    if (pathname !== '/staff/orders') navigate('/staff/orders');
  };

  const navItems = [
    { to: '/staff/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/staff/orders', label: 'My work orders', icon: ClipboardList, badge: active },
    { to: '/staff/settings', label: 'Settings', icon: Settings },
  ];

  const sidebarExtra = (
    <div className="mt-8 bg-blue-50/60 border border-blue-100 rounded-xl p-4">
      <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-3"><HardHat className="w-4 h-4" /></div>
      <h4 className="font-semibold text-slate-800 text-sm">Workflow</h4>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
        Pending → In Progress → Resolved. Add notes and a photo as proof when you finish a job.
      </p>
    </div>
  );

  return (
    <>
      <DashboardLayout
        navItems={navItems}
        user={user}
        onLogout={logout}
        sidebarExtra={sidebarExtra}
        search={<SearchBar value={list.filters.search} onChange={onSearch} placeholder="Search work orders, locations, IDs..." />}
      >
        <Outlet
          context={{
            orders, loading: ordersQ.loading, error: ordersQ.error, reload: ordersQ.reload,
            list, busyId, startWork,
            openResolve: (o) => setResolvingId(o.id),
            openDetail: (o) => setSelectedId(o.id),
          }}
        />
      </DashboardLayout>

      {selected && (
        <ReportDetailModal
          report={workOrderToReport(selected)}
          onClose={() => setSelectedId(null)}
          onUpdated={() => ordersQ.reload(true)}
          extra={
            <NearbyTasksCard
              current={selected}
              items={nearbyWorkOrders(selected, orders)}
              onOpen={(o) => setSelectedId(o.id)}
              onStart={startWork}
              onResolve={(o) => { setSelectedId(null); setResolvingId(o.id); }}
            />
          }
        />
      )}
      {resolving && (
        <ResolveModal order={resolving} onClose={() => setResolvingId(null)} onResolved={() => ordersQ.reload(true)} />
      )}
    </>
  );
}
