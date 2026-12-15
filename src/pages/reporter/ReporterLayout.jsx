import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FileText, LayoutDashboard, LifeBuoy, Settings, TriangleAlert } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import SearchBar from '../../components/layout/SearchBar';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ReportFormModal from '../../components/reports/ReportFormModal';
import ReportDetailModal from '../../components/reports/ReportDetailModal';
import ReopenModal from '../../components/reports/ReopenModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useI18n } from '../../i18n/LanguageContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useMyReports } from '../../hooks/useMyReports';
import { useRealtime } from '../../hooks/useRealtime';
import { reportAccessors, useListFilters } from '../../hooks/useListFilters';
import { deleteReport, fetchReports, fetchResolvedThisMonthCount } from '../../services/reports';
import { logAudit } from '../../services/audit';

export default function ReporterLayout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const reportsQ = useAsyncData(() => fetchReports({ reporterId: user.id }), [user.id]);
  const pulseQ = useAsyncData(fetchResolvedThisMonthCount, []);
  useRealtime(['reports', 'work_orders', 'resolution'], () => {
    reportsQ.reload(true);
    pulseQ.reload(true);
  });

  const list = useListFilters(reportsQ.data, reportAccessors);
  const { ids: myReportIds, count: myCount, remember: rememberReport } = useMyReports();
  const [showForm, setShowForm] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [requesting, setRequesting] = useState(null);
  const [mineOnly, setMineOnly] = useState(false);

  const reports = reportsQ.data || [];
  const selected = reports.find((r) => r.id === selectedId) || null;
  // "My recent submissions" is tracked in localStorage, so guests keep their own shortcut.
  const visible = mineOnly ? list.filtered.filter((r) => myReportIds.has(String(r.id))) : list.filtered;

  const onSearch = (value) => {
    list.setFilter('search', value);
    if (!['/reporter/overview', '/reporter/reports'].includes(pathname)) navigate('/reporter/reports');
  };

  const confirmDelete = async () => {
    try {
      await deleteReport(deleting.id);
      logAudit({ userId: user.id, action: 'report.deleted', entityType: 'report', entityId: deleting.id, details: { code: deleting.report_code } });
      toast.success(`Report ${deleting.report_code} deleted.`);
      setSelectedId(null);
      reportsQ.reload(true);
    } catch (e) {
      toast.error(e.message || 'Could not delete the report.');
      throw e;
    }
  };

  const navItems = [
    { to: '/reporter/overview', label: t('nav.overview'), icon: LayoutDashboard },
    { to: '/reporter/reports', label: user.isGuest ? t('nav.reportsGuest') : t('nav.reportsMine'), icon: FileText, badge: user.isGuest ? myCount : reports.length },
    { to: '/reporter/help', label: t('nav.help'), icon: LifeBuoy },
    { to: '/reporter/settings', label: t('nav.settings'), icon: Settings },
  ];

  const sidebarExtra = (
    <div className="mt-8 bg-blue-50/60 border border-blue-100 rounded-xl p-4">
      <div className="w-7 h-7 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-3">
        <TriangleAlert className="w-4 h-4" />
      </div>
      <h4 className="font-semibold text-slate-800 text-sm">{t('sidebar.urgentTitle')}</h4>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
        {t('sidebar.urgentText')}
      </p>
      <button
        onClick={() => navigate('/reporter/help#emergency')}
        className="mt-3 w-full bg-white text-slate-700 text-xs font-semibold py-2 px-3 border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
      >
        {t('sidebar.urgentCta')}
      </button>
    </div>
  );

  return (
    <>
      <DashboardLayout
        navItems={navItems}
        user={user}
        onLogout={logout}
        sidebarExtra={sidebarExtra}
        search={<SearchBar value={list.filters.search} onChange={onSearch} />}
      >
        <Outlet
          context={{
            reports,
            loading: reportsQ.loading,
            error: reportsQ.error,
            reload: reportsQ.reload,
            list,
            visible,
            mineOnly,
            setMineOnly,
            myCount,
            pulse: pulseQ.data,
            pulseLoading: pulseQ.loading,
            openForm: () => setShowForm(true),
            openDetail: (r) => setSelectedId(r.id),
          }}
        />
      </DashboardLayout>

      {showForm && (
        <ReportFormModal
          onClose={() => setShowForm(false)}
          onCreated={(report) => {
            rememberReport(report?.id);
            reportsQ.reload(true);
            pulseQ.reload(true);
            navigate('/reporter/reports');
          }}
        />
      )}

      {selected && (
        <ReportDetailModal
          report={selected}
          onClose={() => setSelectedId(null)}
          footer={
            selected.status === 'Resolved' ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedId(null);
                  setRequesting(selected);
                }}
              >
                Still not fixed? Request a re-check
              </Button>
            ) : !user.isGuest && selected.status === 'Pending' && !selected.work_order ? (
              <Button variant="ghostDanger" onClick={() => setDeleting(selected)}>Delete this report</Button>
            ) : null
          }
        />
      )}

      {requesting && (
        <ReopenModal
          report={requesting}
          mode="request"
          onClose={() => setRequesting(null)}
          onDone={() => reportsQ.reload(true)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete report?"
          message={`"${deleting.title}" will be permanently removed. This can only be done while it is still unassigned.`}
          confirmLabel="Delete"
          onConfirm={confirmDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
