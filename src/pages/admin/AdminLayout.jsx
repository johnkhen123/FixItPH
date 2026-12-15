import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardList, FileText, LayoutDashboard, ScrollText, Settings, Tags } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/layout/SearchBar';
import AssignModal from '../../components/reports/AssignModal';
import ReopenModal from '../../components/reports/ReopenModal';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useRealtime } from '../../hooks/useRealtime';
import { reportAccessors, useListFilters } from '../../hooks/useListFilters';
import { deleteReport, fetchReports } from '../../services/reports';
import { fetchStaff } from '../../services/users';
import { fetchCategories } from '../../services/categories';
import { logAudit } from '../../services/audit';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Admin dashboard: the only place allowed to request reporter_name / contact_number.
  const reportsQ = useAsyncData(() => fetchReports({ canSeeContact: true }), []);
  const staffQ = useAsyncData(fetchStaff, []);
  const categoriesQ = useAsyncData(() => fetchCategories(), []);
  useRealtime(['reports', 'work_orders', 'resolution'], () => reportsQ.reload(true));
  useRealtime(['categories'], () => categoriesQ.reload(true));

  const list = useListFilters(reportsQ.data, reportAccessors);
  const [assigning, setAssigning] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [reopening, setReopening] = useState(null);

  const reports = reportsQ.data || [];
  const unassigned = reports.filter((r) => !r.work_order && r.status !== 'Resolved').length;

  const onSearch = (v) => {
    list.setFilter('search', v);
    if (pathname !== '/admin/reports') navigate('/admin/reports');
  };

  const confirmDelete = async () => {
    try {
      await deleteReport(deleting.id);
      logAudit({
        userId: user.id, action: 'report.deleted', entityType: 'report', entityId: deleting.id,
        details: { code: deleting.report_code, title: deleting.title },
      });
      toast.success(`Report ${deleting.report_code} deleted.`);
      reportsQ.reload(true);
    } catch (e) {
      toast.error(e.message || 'Could not delete the report.');
      throw e;
    }
  };

  const navItems = [
    { to: '/admin/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/reports', label: 'Reports', icon: FileText, badge: unassigned },
    { to: '/admin/work-orders', label: 'Work orders', icon: ClipboardList },
    { to: '/admin/categories', label: 'Categories', icon: Tags },
    { to: '/admin/audit', label: 'Audit logs', icon: ScrollText },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      <DashboardLayout
        navItems={navItems}
        user={user}
        onLogout={logout}
        search={<SearchBar value={list.filters.search} onChange={onSearch} placeholder="Search reports, people, locations, IDs..." />}
      >
        <Outlet
          context={{
            reports, loading: reportsQ.loading, error: reportsQ.error, reload: reportsQ.reload,
            staff: staffQ.data || [],
            categories: categoriesQ.data || [],
            categoriesLoading: categoriesQ.loading,
            categoriesError: categoriesQ.error,
            reloadCategories: categoriesQ.reload,
            list,
            openAssign: setAssigning,
            requestDelete: setDeleting,
            requestReopen: setReopening,
          }}
        />
      </DashboardLayout>

      {assigning && (
        <AssignModal
          report={assigning}
          reports={reports}
          staff={staffQ.data || []}
          onClose={() => setAssigning(null)}
          onAssigned={() => reportsQ.reload(true)}
        />
      )}
      {reopening && (
        <ReopenModal
          report={reopening}
          onClose={() => setReopening(null)}
          onDone={() => reportsQ.reload(true)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete report?"
          message={`${deleting.report_code} "${deleting.title}" and its work order will be permanently deleted.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
