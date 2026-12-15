import { useState } from 'react';
import { CalendarClock, Check, KeyRound, ListOrdered, ShieldCheck } from 'lucide-react';
import Button from '../../components/ui/Button';
import FormField, { inputClass } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePreference } from '../../hooks/usePreference';
import { changePassword } from '../../services/users';

const SORTS = [
  {
    value: 'sla',
    icon: CalendarClock,
    title: 'Nearest SLA deadline',
    hint: 'The work order with the closest due date comes first. Overdue jobs stay at the top.',
  },
  {
    value: 'priority',
    icon: ListOrdered,
    title: 'Highest priority',
    hint: 'Critical and High work orders come first, then the nearest deadline.',
  },
];

function SortCard({ active, icon: Icon, title, hint, onClick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={title}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
        active
          ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500'
          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
      }`}
    >
      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-800">{title}</span>
          {active && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{hint}</span>
      </span>
    </button>
  );
}

export default function StaffSettings() {
  const { user } = useAuth();
  const toast = useToast();
  const [sort, setSort] = usePreference('fixitph_staff_sort', 'sla');
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.current) return setError('Enter your current password.');
    if (form.next.length < 6) return setError('The new password must be at least 6 characters.');
    if (form.next !== form.confirm) return setError('The new passwords do not match.');
    if (form.next === form.current) return setError('Choose a new password that is different from the current one.');

    setBusy(true);
    try {
      await changePassword({ userId: user.id, currentPassword: form.current, newPassword: form.next });
      toast.success('Password updated. Use the new password the next time you sign in.');
      setForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      setError(err.message || 'Could not update the password.');
    } finally {
      setBusy(false);
    }
  };

  const card = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6';

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Maintenance Portal</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500 mt-1">Choose how your work queue is ordered and keep your account secure.</p>
      </div>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
          <ListOrdered className="w-5 h-5 text-blue-600" /> Work queue default sort
        </h3>
        <p className="text-xs text-slate-500 mt-1">Used by “My work orders”. You can still filter the list at any time.</p>
        <div role="radiogroup" aria-label="Work queue default sort" className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SORTS.map((option) => (
            <SortCard
              key={option.value}
              active={sort === option.value}
              icon={option.icon}
              title={option.title}
              hint={option.hint}
              onClick={() => setSort(option.value)}
            />
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-blue-600" /> Update password
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Signed in as <span className="font-semibold text-slate-700">{user.email}</span>. Use at least 6 characters.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4 max-w-md">
          <FormField label="Current password" required>
            <input
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={form.current}
              onChange={(e) => set('current', e.target.value)}
            />
          </FormField>
          <FormField label="New password" required hint="At least 6 characters.">
            <input
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={form.next}
              onChange={(e) => set('next', e.target.value)}
            />
          </FormField>
          <FormField label="Confirm new password" required>
            <input
              type="password"
              autoComplete="new-password"
              className={inputClass}
              value={form.confirm}
              onChange={(e) => set('confirm', e.target.value)}
            />
          </FormField>

          {error && (
            <p role="alert" className="text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed">
              {error}
            </p>
          )}

          <Button type="submit" loading={busy}>Update password</Button>
        </form>

        <p className="mt-4 flex items-start gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Your password is checked by the database. Nobody can read it from the app.
        </p>
      </section>
    </>
  );
}
