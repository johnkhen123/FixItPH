import { useState } from 'react';
import { Banknote, Check, Info, Package, PencilLine, X } from 'lucide-react';
import Button from '../ui/Button';
import { inputClass } from '../ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { updateReport } from '../../services/reports';
import { logAudit } from '../../services/audit';
import { parseMaterials } from '../../utils/estimator';
import { ROLES } from '../../utils/constants';

/** Material names as small wrap-safe chips. `max` shows "+N more" instead of a long list. */
export function MaterialsChips({ materials = [], max, className = '' }) {
  if (!materials.length) return null;
  const shown = max ? materials.slice(0, max) : materials;
  const extra = materials.length - shown.length;
  return (
    <ul className={`flex flex-wrap gap-1.5 min-w-0 ${className}`}>
      {shown.map((material) => (
        <li
          key={material}
          className="max-w-full break-words rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[11px] sm:text-xs font-medium text-slate-700"
        >
          {material}
        </li>
      ))}
      {extra > 0 && (
        <li className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
          +{extra} more
        </li>
      )}
    </ul>
  );
}

/**
 * The compact "Estimated Cost & Needed Materials" card.
 * Used live in the report form and for the stored estimate in report / work order views.
 */
export default function CostEstimateCard({ costLabel, materials = [], basis, disclaimer, actions, className = '' }) {
  return (
    <section className={`rounded-2xl border border-blue-100 bg-blue-50/60 p-4 space-y-3 min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-white border border-blue-100 text-blue-700 flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">Estimated Cost</p>
            <p className="text-lg sm:text-xl font-bold text-slate-900 break-words">{costLabel || 'Not set'}</p>
          </div>
        </div>
        {actions}
      </div>

      {materials.length > 0 && (
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1">
            <Package className="w-3.5 h-3.5" /> Possible Needed Materials
          </p>
          <MaterialsChips materials={materials} />
        </div>
      )}

      {basis && <p className="text-[11px] text-slate-500 break-words">{basis}</p>}

      {disclaimer && (
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span className="min-w-0">{disclaimer}</span>
        </p>
      )}
    </section>
  );
}

/**
 * Stored estimate for a report, with an override form for Administrator / Maintenance
 * Staff when the site inspection finds a different scope of work.
 */
export function ReportEstimate({ report, onUpdated }) {
  const { user } = useAuth();
  const toast = useToast();
  const canEdit = user?.role === ROLES.ADMIN || user?.role === ROLES.STAFF;

  const [editing, setEditing] = useState(false);
  const [cost, setCost] = useState('');
  const [materials, setMaterials] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);

  const currentCost = saved?.estimated_cost ?? report.estimated_cost ?? '';
  const currentMaterials = parseMaterials(saved?.needed_materials ?? report.needed_materials);
  const note = 'Automated initial estimate. The final cost may change after inspection.';

  const startEdit = () => {
    setCost(currentCost);
    setMaterials(currentMaterials.join(', '));
    setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    const nextCost = cost.trim();
    const materialList = parseMaterials(materials);
    setBusy(true);
    try {
      await updateReport(report.id, {
        estimated_cost: nextCost || null,
        needed_materials: materialList.length ? materialList : null,
      });
      setSaved({ estimated_cost: nextCost, needed_materials: materialList });
      setEditing(false);
      logAudit({
        userId: user.id,
        action: 'report.estimate_updated',
        entityType: 'report',
        entityId: report.id,
        details: { code: report.report_code, estimated_cost: nextCost },
      });
      toast.success('Estimate updated after inspection.');
      onUpdated?.();
    } catch (err) {
      toast.error(err.message || 'Could not update the estimate.');
    } finally {
      setBusy(false);
    }
  };

  if (canEdit && editing) {
    return (
      <form onSubmit={save} className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-3">
        <p className="text-sm font-bold text-slate-800">Update estimate after inspection</p>
        <label className="block text-xs font-semibold text-slate-600">
          <span className="block mb-1">Estimated cost</span>
          <input
            className={inputClass}
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            maxLength={60}
            placeholder="e.g. ₱1,500 – ₱3,200"
          />
        </label>
        <label className="block text-xs font-semibold text-slate-600">
          <span className="block mb-1">Needed materials (separate with commas)</span>
          <textarea
            rows={2}
            className={inputClass}
            value={materials}
            onChange={(e) => setMaterials(e.target.value)}
            maxLength={400}
            placeholder="e.g. PVC pipe, Teflon tape, Sealant"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" type="submit" loading={busy}>
            <Check className="w-4 h-4" /> Save estimate
          </Button>
          <Button size="sm" type="button" variant="secondary" onClick={() => setEditing(false)} disabled={busy}>
            <X className="w-4 h-4" /> Cancel
          </Button>
        </div>
      </form>
    );
  }

  return (
    <CostEstimateCard
      costLabel={currentCost}
      materials={currentMaterials}
      disclaimer={note}
      actions={
        canEdit ? (
          <Button size="sm" variant="secondary" onClick={startEdit} className="shrink-0">
            <PencilLine className="w-3.5 h-3.5" /> Edit
          </Button>
        ) : null
      }
    />
  );
}
