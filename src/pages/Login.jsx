import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import FixItLogo from '../components/brand/FixItLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Button from '../components/ui/Button';
import { FullPageSpinner } from '../components/ui/Spinner';
import { ROLE_HOME } from '../utils/constants';

export default function Login() {
  const { user, isGuest, initializing, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (initializing) return <FullPageSpinner />;
  // Naka-login na ang Staff/Admin -> diretso sa dashboard nila
  if (!isGuest) return <Navigate to={ROLE_HOME[user.role]} replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    try {
      const profile = await login(email, password);
      toast.success(`Welcome back, ${profile.full_name}!`);
      navigate(ROLE_HOME[profile.role], { replace: true });
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const field =
    'w-full px-3 py-2 min-h-11 text-base sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="min-h-dvh bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full min-w-0 bg-white rounded-2xl shadow-xl p-5 sm:p-8 border border-gray-100">
        <div className="text-center mb-8">
          <FixItLogo
            direction="column"
            markClassName="w-16 h-16"
            wordmarkClassName="text-2xl"
            tagline="Staff / Admin Login"
            taglineClassName="text-xs text-gray-500 mt-1.5"
          />
        </div>

        {errorMessage && (
          <div role="alert" className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs rounded">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-gray-600 mb-1">Email Address</label>
            <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email address" className={field} />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${field} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <Button type="submit" loading={loading} className="w-full py-2.5">
            {loading ? 'Authenticating...' : 'Sign In'}
          </Button>
        </form>

        <Link to="/reporter/overview" className="mt-4 flex min-h-11 items-center justify-center gap-1.5 text-sm sm:text-xs font-semibold text-slate-500 hover:text-blue-600">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Community Portal
        </Link>
      </div>
    </div>
  );
}
