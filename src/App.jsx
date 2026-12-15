import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import RequireRole from './components/layout/RequireRole';
import { FullPageSpinner } from './components/ui/Spinner';
import { useAuth } from './context/AuthContext';
import { ROLES, ROLE_HOME } from './utils/constants';

import ReporterLayout from './pages/reporter/ReporterLayout';
import ReporterOverview from './pages/reporter/ReporterOverview';
import MyReports from './pages/reporter/MyReports';
import HelpGuidelines from './pages/reporter/HelpGuidelines';
import ReporterSettings from './pages/reporter/ReporterSettings';

import StaffLayout from './pages/staff/StaffLayout';
import StaffOverview from './pages/staff/StaffOverview';
import StaffOrders from './pages/staff/StaffOrders';
import StaffSettings from './pages/staff/StaffSettings';

import AdminLayout from './pages/admin/AdminLayout';
import AdminOverview from './pages/admin/AdminOverview';
import AdminReports from './pages/admin/AdminReports';
import AdminWorkOrders from './pages/admin/AdminWorkOrders';
import AdminCategories from './pages/admin/AdminCategories';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AdminSettings from './pages/admin/AdminSettings';

// "/" at anumang hindi kilalang URL:
//  - walang login (Guest)  -> diretso sa Reporter Portal
//  - naka-login na Staff   -> /staff/overview
//  - naka-login na Admin   -> /admin/overview
function HomeRedirect() {
  const { user, initializing } = useAuth();
  if (initializing) return <FullPageSpinner />;
  return <Navigate to={ROLE_HOME[user.role] || ROLE_HOME[ROLES.REPORTER]} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Staff / Admin login lang */}
      <Route path="/login" element={<Login />} />

      {/* Community Reporter Portal — walang login, bukas sa lahat */}
      <Route path="/reporter" element={<RequireRole role={ROLES.REPORTER}><ReporterLayout /></RequireRole>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<ReporterOverview />} />
        <Route path="reports" element={<MyReports />} />
        <Route path="help" element={<HelpGuidelines />} />
        <Route path="settings" element={<ReporterSettings />} />
      </Route>

      {/* Maintenance Staff Portal */}
      <Route path="/staff" element={<RequireRole role={ROLES.STAFF}><StaffLayout /></RequireRole>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<StaffOverview />} />
        <Route path="orders" element={<StaffOrders />} />
        <Route path="settings" element={<StaffSettings />} />
      </Route>

      {/* Administrator Portal */}
      <Route path="/admin" element={<RequireRole role={ROLES.ADMIN}><AdminLayout /></RequireRole>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<AdminOverview />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="work-orders" element={<AdminWorkOrders />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="audit" element={<AdminAuditLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
