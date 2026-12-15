import { useCallback, useEffect, useState } from 'react';
import {
  Building2, Clock, Phone, Plus, ShieldCheck, Trash2, UserPlus, Users,
} from 'lucide-react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import FormField, { inputClass } from '../../components/ui/FormField';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAppSettings } from '../../hooks/useAppSettings';
import { saveSetting } from '../../services/settings';
import { createAccount, fetchAccounts, setAccountActive } from '../../services/users';
import { logAudit } from '../../services/audit';
import { PRIORITIES, PRIORITY_STYLES, ROLES } from '../../utils/constants';

const SLA_HELP = {
  Low: 'Minor or cosmetic work that can be scheduled.',
  Medium: 'A real nuisance that needs repair soon.',
  High: 'Serious problem affecting many people.',
  Critical: 'Immediate danger to people or property.',
};

const card = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6';

function Notice({ children, tone = 'amber' }) {
  const tones = {
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
    blue: 'bg-blue-50 border-blue-200 text-blue-800',
  };
  return <p className={`text-[13px] leading-relaxed border rounded-xl px-3.5 py-2.5 ${tones[tone]}`}>{children}</p>;
}

function AddAccountModal({ onClose, onCreated }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: ROLES.STAFF });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.full_name.trim().length < 2) return setError('Enter the full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 6) return setError('The password must be at least 6 characters.');

    setBusy(true);
    try {
      const account = await createAccount({
        fullName: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      logAudit({
        userId: user.id,
        action: 'account.created',
        entityType: 'user',
        entityId: account?.id,
        details: { email: form.email.trim(), role: form.role },
      });
      toast.success(`${form.full_name.trim()} can now sign in as ${form.role}.`);
      onCreated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Add staff or admin account"
      subtitle="The new account can sign in at /login right away."
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="add-account-form" loading={busy}>Create account</Button>
        </>
      }
    >
      <form id="add-account-form" onSubmit={submit} className="space-y-4">
        <FormField label="Full name" required>
          <input className={inputClass} maxLength={80} value={form.full_name} onChange={(e) => set('full_name', e.target.value)} placeholder="e.g. Maria Santos" />
        </FormField>
        <FormField label="Email" required>
          <input type="email" className={inputClass} autoComplete="off" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="name@fixitph.local" />
        </FormField>
        <FormField label="Temporary password" required hint="At least 6 characters. Share it with the person, then ask them to change it in their settings.">
          <input type="password" className={inputClass} autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} />
        </FormField>
        <FormField label="Role" required>
          <select className={inputClass} value={form.role} onChange={(e) => set('role', e.target.value)}>
            <option value={ROLES.STAFF}>{ROLES.STAFF}</option>
            <option value={ROLES.ADMIN}>{ROLES.ADMIN}</option>
          </select>
        </FormField>
        {error && (
          <p role="alert" className="text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5 leading-relaxed">{error}</p>
        )}
      </form>
    </Modal>
  );
}

export default function AdminSettings() {
  const { user } = useAuth();
  const toast = useToast();
  const { settings, source } = useAppSettings();

  // SLA policy. The draft stays null until the admin edits a field, so the values
  // loaded from the database appear without an extra render pass.
  const [hoursDraft, setHoursDraft] = useState(null);
  const hours = hoursDraft ?? settings.sla_hours;
  const setHours = (updater) => setHoursDraft((current) => updater(current ?? settings.sla_hours));
  const [savingSla, setSavingSla] = useState(false);

  // Emergency hotlines, same draft pattern.
  const [hotlinesDraft, setHotlinesDraft] = useState(null);
  const hotlines = hotlinesDraft ?? settings.emergency_contacts;
  const setHotlines = (updater) => setHotlinesDraft((current) => updater(current ?? settings.emergency_contacts));
  const [savingHotlines, setSavingHotlines] = useState(false);

  // Accounts
  const [accounts, setAccounts] = useState([]);
  const [activeKnown, setActiveKnown] = useState(true);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [confirming, setConfirming] = useState(null);

  const loadAccounts = useCallback(async () => {
    try {
      const result = await fetchAccounts();
      setAccounts(result.accounts);
      setActiveKnown(result.activeKnown);
      setAccountsError('');
    } catch (err) {
      setAccountsError(err.message || 'Could not load the accounts.');
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const saveSla = async () => {
    const clean = {};
    for (const level of PRIORITIES) {
      const value = Number(hours[level]);
      if (!Number.isFinite(value) || value <= 0) {
        toast.error(`Enter a number of hours greater than 0 for ${level}.`);
        return;
      }
      clean[level] = Math.round(value);
    }
    setSavingSla(true);
    try {
      const { shared } = await saveSetting('sla_hours', clean);
      logAudit({ userId: user.id, action: 'settings.sla_updated', entityType: 'settings', entityId: 'sla_hours', details: clean });
      toast.success(shared ? 'SLA policy saved for everyone.' : 'SLA policy saved on this device. Run settings.sql to share it.');
    } finally {
      setSavingSla(false);
    }
  };

  const setHotline = (index, key, value) =>
    setHotlines((rows) => rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  const addHotline = () => setHotlines((rows) => [...rows, { name: '', number: '', note: '' }]);
  const removeHotline = (index) => setHotlines((rows) => rows.filter((_, i) => i !== index));

  const saveHotlines = async () => {
    const clean = hotlines
      .map((row) => ({ name: row.name.trim(), number: row.number.trim(), note: row.note.trim() }))
      .filter((row) => row.name);
    if (!clean.length) {
      toast.error('Add at least one hotline with a name.');
      return;
    }
    setSavingHotlines(true);
    try {
      const { shared } = await saveSetting('emergency_contacts', clean);
      logAudit({ userId: user.id, action: 'settings.hotlines_updated', entityType: 'settings', entityId: 'emergency_contacts', details: { count: clean.length } });
      toast.success(shared ? 'Emergency hotlines saved for everyone.' : 'Hotlines saved on this device. Run settings.sql to share them.');
    } finally {
      setSavingHotlines(false);
    }
  };

  const toggleAccount = async () => {
    const { account, next } = confirming;
    try {
      await setAccountActive(account.id, next);
      logAudit({
        userId: user.id,
        action: next ? 'account.activated' : 'account.deactivated',
        entityType: 'user',
        entityId: account.id,
        details: { email: account.email, role: account.role },
      });
      toast.success(`${account.full_name} ${next ? 'activated' : 'deactivated'}.`);
      setConfirming(null);
      loadAccounts();
    } catch (err) {
      toast.error(err.message || 'Could not update the account.');
      throw err; // keeps the dialog open so the admin can try again
    }
  };

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Administrator Portal</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500 mt-1">SLA targets, emergency hotlines and the staff and admin accounts.</p>
      </div>

      {source === 'local' && (
        <Notice>
          These settings are saved on this device only. Run <span className="font-semibold">settings.sql</span> once in Supabase to share them with every user.
        </Notice>
      )}

      {/* SLA policy */}
      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" /> SLA policy
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          Target hours per severity level. The due date of a new work order is filled in from these values.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PRIORITIES.map((level) => (
            <div key={level} className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${PRIORITY_STYLES[level].badge}`}>{level}</span>
                <span className="text-xs text-slate-400">hours</span>
              </div>
              <input
                type="number"
                min="1"
                max="720"
                step="1"
                aria-label={`SLA target hours for ${level}`}
                className={`${inputClass} mt-3`}
                value={hours[level] ?? ''}
                onChange={(e) => setHours((h) => ({ ...h, [level]: e.target.value }))}
              />
              <p className="text-[13px] text-slate-500 mt-2 leading-relaxed">{SLA_HELP[level]}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={saveSla} loading={savingSla}>Save SLA policy</Button>
          <p className="text-xs text-slate-400">
            Critical {hours.Critical || 0}h · High {hours.High || 0}h · Medium {hours.Medium || 0}h · Low {hours.Low || 0}h
          </p>
        </div>
      </section>

      {/* Emergency hotlines */}
      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
          <Phone className="w-5 h-5 text-blue-600" /> Emergency hotlines
        </h3>
        <p className="text-xs text-slate-500 mt-1">Shown in the community Help & guidelines page. Leave the number blank if it is not set yet.</p>

        <div className="mt-4 space-y-3">
          {hotlines.map((row, index) => (
            <div key={`${row.name}-${index}`} className="rounded-xl border border-slate-200 p-3 sm:p-4 space-y-2">
              <div className="flex items-start gap-2">
                <input
                  className={inputClass}
                  aria-label={`Hotline name ${index + 1}`}
                  placeholder="Hotline name"
                  value={row.name}
                  onChange={(e) => setHotline(index, 'name', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => removeHotline(index)}
                  aria-label={`Remove ${row.name || 'hotline'}`}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  className={inputClass}
                  aria-label={`Hotline number ${index + 1}`}
                  placeholder="Number, e.g. 911"
                  value={row.number}
                  onChange={(e) => setHotline(index, 'number', e.target.value)}
                />
                <input
                  className={inputClass}
                  aria-label={`Hotline note ${index + 1}`}
                  placeholder="Short note"
                  value={row.note}
                  onChange={(e) => setHotline(index, 'note', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={addHotline}><Plus className="w-4 h-4" /> Add hotline</Button>
          <Button onClick={saveHotlines} loading={savingHotlines}>Save hotlines</Button>
        </div>
      </section>

      {/* Accounts */}
      <section className={card}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" /> Staff & admin accounts
            </h3>
            <p className="text-xs text-slate-500 mt-1">Deactivating an account keeps its history but blocks the sign-in.</p>
          </div>
          <Button onClick={() => setShowAdd(true)}><UserPlus className="w-4 h-4" /> Add account</Button>
        </div>

        {!activeKnown && (
          <div className="mt-4">
            <Notice>
              Account status is not available yet. Run <span className="font-semibold">settings.sql</span> once in Supabase to turn deactivation on.
            </Notice>
          </div>
        )}

        <div className="mt-4">
          {accountsLoading ? (
            <ListSkeleton rows={3} />
          ) : accountsError ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3.5 py-3">{accountsError}</p>
          ) : !accounts.length ? (
            <p className="text-sm text-slate-500">No staff or admin accounts yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {accounts.map((account) => {
                const isSelf = String(account.id) === String(user.id);
                return (
                  <li key={account.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {account.full_name}
                        {isSelf && <span className="ml-2 text-[10px] font-bold uppercase text-blue-700 bg-blue-100 rounded px-1.5 py-0.5">You</span>}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{account.email}</p>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-0.5">{account.role}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[10px] font-bold uppercase rounded px-2 py-0.5 ${account.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {account.is_active ? 'Active' : 'Inactive'}
                      </span>
                      <Button
                        size="sm"
                        variant={account.is_active ? 'secondary' : 'primary'}
                        disabled={isSelf || !activeKnown}
                        title={isSelf ? 'You cannot deactivate your own account.' : undefined}
                        onClick={() => setConfirming({ account, next: !account.is_active })}
                      >
                        {account.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs text-slate-400 leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Reporter contact numbers and cost estimates are never part of this list. The app only requests id, name, email, role and status.
        </p>
      </section>

      <p className="flex items-start gap-2 text-xs text-slate-400 px-1">
        <Building2 className="w-4 h-4 shrink-0" />
        SLA targets and hotlines are shared through the app_settings table. Run settings.sql once to enable sharing.
      </p>

      {showAdd && <AddAccountModal onClose={() => setShowAdd(false)} onCreated={loadAccounts} />}

      {confirming && (
        <ConfirmDialog
          title={confirming.next ? 'Activate account?' : 'Deactivate account?'}
          message={
            confirming.next
              ? `${confirming.account.full_name} can sign in again.`
              : `${confirming.account.full_name} will not be able to sign in. Their reports and work orders stay unchanged.`
          }
          confirmLabel={confirming.next ? 'Activate' : 'Deactivate'}
          onConfirm={toggleAccount}
          onClose={() => setConfirming(null)}
        />
      )}
    </>
  );
}
