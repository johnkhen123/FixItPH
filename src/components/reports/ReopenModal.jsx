import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FormField, { inputClass } from '../ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { reopenReport } from '../../services/reports';
import { logAudit } from '../../services/audit';

/**
 * Two ways a resolved fix gets another look:
 * - mode="reopen": an Administrator sends the report back to "Reopened" /
 *   "In Progress" and the crew picks it up again.
 * - mode="request": a resident flags "Still not fixed"; the admin team gets a
 *   re-check request (audit trail) without changing the status themselves.
 */
export default function ReopenModal({ report, mode = 'reopen', onClose, onDone }) {
  const { user } = useAuth();
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const isRequest = mode === 'request';

  const submit = async (event) => {
    event.preventDefault();
    const note = reason.trim();
    setBusy(true);
    try {
      if (isRequest) {
        await logAudit({
          userId: user.id,
          action: 'report.reopen_requested',
          entityType: 'report',
          entityId: report.id,
          details: {
            code: report.report_code,
            title: report.title,
            location: report.location,
            reason: note || null,
          },
        });
        toast.success(`Sent. The admin team will re-check ${report.report_code}.`);
      } else {
        const updated = await reopenReport({ report, reason: note });
        logAudit({
          userId: user.id,
          action: 'report.reopened',
          entityType: 'report',
          entityId: report.id,
          details: {
            code: report.report_code,
            title: report.title,
            status: updated?.status || 'In Progress',
            reason: note || null,
          },
        });
        toast.success(`${report.report_code} reopened as “${updated?.status || 'In Progress'}”.`);
      }
      onDone?.();
      onClose?.();
    } catch (err) {
      toast.error(err.message || 'Could not update this report. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isRequest ? 'Still not fixed?' : 'Reopen report'}
      subtitle={`${report.report_code} • ${report.title}`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="reopen-form" loading={busy}>
            <RotateCcw className="w-4 h-4" />
            {isRequest ? 'Send re-check request' : 'Reopen report'}
          </Button>
        </>
      }
    >
      <form id="reopen-form" onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600 leading-relaxed">
          {isRequest
            ? 'Tell us what is still wrong. The admin team will re-check the repair and send the crew back if needed. The before and after photos stay with the report.'
            : 'The report goes back to the active list so the crew can inspect the repair. The previous resolution and its after photo are kept for reference.'}
        </p>
        <FormField
          label="What still needs fixing? (optional)"
          hint={isRequest ? 'For example: the leak came back the next day.' : 'Shared with the assigned staff member.'}
        >
          <textarea
            rows={4}
            className={inputClass}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. The pothole was patched but it caved in again after the rain."
          />
        </FormField>
      </form>
    </Modal>
  );
}
