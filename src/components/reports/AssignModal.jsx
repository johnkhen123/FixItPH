import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FormField, { inputClass } from '../ui/FormField';
import { CombinedTripSummary, NearbyReportsPicker } from './NearbyReports';
import ReporterContactBox from './ReporterContactBox';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { assignReport } from '../../services/workOrders';
import { updateReport } from '../../services/reports';
import { logAudit } from '../../services/audit';
import { PRIORITIES } from '../../utils/constants';
import { nearbyOpenReports } from '../../utils/locationGrouping';
import { combineEstimates } from '../../utils/estimator';
import { useAppSettings } from '../../hooks/useAppSettings';
import { slaDueDate } from '../../utils/sla';

export default function AssignModal({ report, staff, reports = [], onClose, onAssigned }) {
  const { user } = useAuth();
  const toast = useToast();
  const { settings } = useAppSettings();
  const existing = report.work_order;

  // Unassigned reports in the same area can ride along with this assignment.
  // Same 300 m / same-street rule as the report detail modal.
  const nearby = nearbyOpenReports(report, reports, { onlyUnassigned: true });

  const [staffId, setStaffId] = useState(existing?.assigned_to || '');
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [priority, setPriority] = useState(report.priority);
  // A date the admin typed is kept; otherwise the SLA target fills it in.
  const [dueOverride, setDueOverride] = useState(existing?.due_date || null);
  const dueDate = dueOverride ?? slaDueDate(priority, settings.sla_hours);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedNearby, setSelectedNearby] = useState(() => nearby.map((r) => r.id));

  const toggleNearby = (id) =>
    setSelectedNearby((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  const toggleAllNearby = (checked) => setSelectedNearby(checked ? nearby.map((r) => r.id) : []);

  // The primary report plus every ticked neighbour: one trip, one combined estimate.
  const tripReports = [report, ...nearby.filter((r) => selectedNearby.includes(r.id))];
  const combined = combineEstimates(tripReports);

  const submit = async (e) => {
    e.preventDefault();
    if (!staffId) return setError('Select a staff member.');
    setBusy(true);
    try {
      await assignReport({ reportId: report.id, staffId, adminId: user.id, instructions: instructions.trim(), dueDate });
      if (priority !== report.priority) await updateReport(report.id, { priority });
      const assignee = staff.find((s) => String(s.id) === String(staffId));
      logAudit({
        userId: user.id,
        action: existing ? 'work_order.reassigned' : 'work_order.assigned',
        entityType: 'report',
        entityId: report.id,
        details: {
          code: report.report_code,
          assigned_to: assignee?.full_name,
          due_date: dueDate || null,
          priority,
          trip_reports: tripReports.length,
          trip_estimated_cost: combined.costLabel || null,
        },
      });

      // Same trip: give every ticked nearby report its own work order for this staff member.
      const batch = nearby.filter((r) => selectedNearby.includes(r.id));
      if (batch.length) {
        await Promise.all(
          batch.map((r) =>
            assignReport({ reportId: r.id, staffId, adminId: user.id, instructions: '', dueDate })
          )
        );
        batch.forEach((r) =>
          logAudit({
            userId: user.id,
            action: 'work_order.batch_assigned',
            entityType: 'report',
            entityId: r.id,
            details: {
              code: r.report_code,
              title: r.title,
              location: r.location,
              assigned_to: assignee?.full_name,
              due_date: dueDate || null,
              grouped_with: report.report_code,
              trip_estimated_cost: combined.costLabel || null,
            },
          })
        );
      }

      toast.success(
        batch.length
          ? `${report.report_code} plus ${batch.length} nearby ${batch.length === 1 ? 'report' : 'reports'} assigned to ${assignee?.full_name}${combined.costLabel ? ` • combined ${combined.costLabel}` : ''}.`
          : `${report.report_code} ${existing ? 'reassigned' : 'assigned'} to ${assignee?.full_name}.`
      );
      onAssigned?.();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not assign this report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={existing ? 'Reassign work order' : 'Assign work order'}
      subtitle={`${report.report_code} • ${report.title}`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="assign-form" loading={busy} disabled={!staff.length}>{existing ? 'Reassign' : 'Assign'}</Button>
        </>
      }
    >
      <form id="assign-form" onSubmit={submit} className="space-y-4">
        {!staff.length && (
          <div className="p-3 bg-amber-50 border border-amber-100 text-amber-700 text-xs rounded-xl">
            No users with the "Maintenance Staff" role exist yet. Add some in the users table first.
          </div>
        )}
        <ReporterContactBox report={report} />
        <NearbyReportsPicker
          reports={nearby}
          selectedIds={selectedNearby}
          onToggle={toggleNearby}
          onToggleAll={toggleAllNearby}
        />
        <CombinedTripSummary reports={tripReports} />
        <FormField label="Assign to" required error={error}>
          <select className={inputClass} value={staffId} onChange={(e) => { setStaffId(e.target.value); setError(''); }}>
            <option value="">Select maintenance staff</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.email})</option>)}
          </select>
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Priority">
            <select className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </FormField>
          <FormField label="Due date (optional)" hint={`SLA target: ${settings.sla_hours[priority] ?? '—'} hours for ${priority}.`}>
            <input
              type="date"
              className={inputClass}
              value={dueDate}
              onChange={(e) => setDueOverride(e.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Instructions (optional)">
          <textarea rows={3} className={inputClass} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Tools needed, safety notes, who to contact on site…" />
        </FormField>
      </form>
    </Modal>
  );
}
