import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FullPageSpinner } from '../ui/Spinner';
import { ROLE_HOME } from '../../utils/constants';

/**
 * - Reporter portal: bukas sa lahat (Guest ang default na user).
 * - Staff / Admin portals: kailangang naka-login; kung Guest, pupunta sa /login.
 */
export default function RequireRole({ role, children }) {
  const { user, isGuest, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageSpinner />;
  if (user.role === role) return children;
  if (isGuest) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
}
