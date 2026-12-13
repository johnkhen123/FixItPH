import Spinner from './Spinner';

const VARIANTS = {
  primary: 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-500/30',
  secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-sm',
  danger: 'bg-red-600 hover:bg-red-700 text-white',
  ghostDanger: 'text-red-600 hover:bg-red-50',
  success: 'bg-emerald-600 hover:bg-emerald-700 text-white',
};
// min-height keeps every tap target comfortable on phones (44px for the default size).
const SIZES = { sm: 'text-xs px-3 py-1.5 min-h-9 rounded-lg', md: 'text-sm px-4 py-2 min-h-11 rounded-xl' };

export default function Button({
  variant = 'primary', size = 'md', loading = false, disabled = false, className = '', children, type = 'button', ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {loading && <Spinner className="w-4 h-4" />}
      {children}
    </button>
  );
}
