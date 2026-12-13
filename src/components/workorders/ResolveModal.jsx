import { useState } from 'react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import FormField, { inputClass } from '../ui/FormField';
import ImagePicker, { emptyImageValue } from '../ui/ImagePicker';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { resolveWorkOrder } from '../../services/workOrders';
import { logAudit } from '../../services/audit';
import { isValidPhotoUrl, resolvePhotoSource } from '../../utils/storage';

export default function ResolveModal({ order, onClose, onResolved }) {
  const { user } = useAuth();
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState(emptyImageValue);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (notes.trim().length < 10) errs.notes = 'Describe what was done (at least 10 characters).';
    if (image.mode === 'url' && image.url.trim() && !isValidPhotoUrl(image.url.trim())) {
      errs.image = 'Enter a valid http(s) image URL or an image data URL.';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      // Storage upload, or the pasted link / data URL as-is.
      const proofUrl = await resolvePhotoSource(image, 'proofs');

      await resolveWorkOrder({ workOrderId: order.id, userId: user.id, notes: notes.trim(), proofUrl });
      logAudit({
        userId: user.id, action: 'work_order.resolved', entityType: 'report', entityId: order.report_id,
        details: { code: order.report?.report_code, has_proof: !!proofUrl },
      });
      toast.success(`${order.report?.report_code} marked as resolved.`);
      onResolved?.();
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not submit the resolution.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Resolve work order"
      subtitle={`${order.report?.report_code} • ${order.report?.title}`}
      onClose={busy ? () => {} : onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" form="resolve-form" variant="success" loading={busy}>Submit resolution</Button>
        </>
      }
    >
      <form id="resolve-form" onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Resolution notes" required error={errors.notes}>
          <textarea rows={4} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What was the cause? What did you repair or replace?" />
        </FormField>
        <FormField label="Proof of repair (optional)" plain>
          <ImagePicker value={image} onChange={setImage} error={errors.image} />
        </FormField>
      </form>
    </Modal>
  );
}
