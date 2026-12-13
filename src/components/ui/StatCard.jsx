import { Skeleton } from './Skeleton';

const TONES = {
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  purple: 'bg-purple-50 text-purple-600',
  red: 'bg-red-50 text-red-600',
  slate: 'bg-slate-100 text-slate-600',
};

export default function StatCard({ label, value, hint, icon: Icon, tone = 'blue', loading = false }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {loading ? (
          <>
            <Skeleton className="h-8 w-16 mt-2" />
            <Skeleton className="h-3 w-24 mt-2" />
          </>
        ) : (
          <>
            <h3 className="text-3xl font-bold text-slate-900 mt-1">{value}</h3>
            {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
          </>
        )}
      </div>
      {Icon && (
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${TONES[tone]}`}>
          <Icon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
}
