import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import FormField, { inputClass } from '../../components/ui/FormField';
import EmptyState, { ErrorState } from '../../components/ui/EmptyState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { createCategory, deleteCategory, updateCategory } from '../../services/categories';
import { logAudit } from '../../services/audit';
import { CATEGORY_ICON_NAMES, CATEGORY_ICONS, getCategoryIcon } from '../../utils/categoryIcons';

function CategoryForm({ category, onClose, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: category?.name || '', description: category?.description || '',
    icon: category?.icon || 'Wrench', is_active: category?.is_active ?? true,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setError('Enter a category name.');
    setBusy(true);
    try {
      const payload = { ...form, name: form.name.trim(), description: form.description.trim() || null };
      const saved = category ? await updateCategory(category.id, payload) : await createCategory(payload);
      logAudit({
        userId: user.id, action: category ? 'category.updated' : 'category.created',
        entityType: 'category', entityId: saved.id, details: { name: saved.name, is_active: saved.is_active },
      });
      toast.success(`Category "${saved.name}" ${category ? 'updated' : 'created'}.`);
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
      toast.error(err.message || 'Could not save the category.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      size="sm"
      title={category ? 'Edit category' : 'New category'}
      onClose={busy ? () => {} : onClose}
      footer={<><Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" form="category-form" loading={busy}>Save</Button></>}
    >
      <form id="category-form" onSubmit={submit} className="space-y-4">
        <FormField label="Name" required error={error}>
          <input className={inputClass} value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(''); }} />
        </FormField>
        <FormField label="Description">
          <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </FormField>
        <FormField label="Icon" plain>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_ICON_NAMES.map((n) => {
              const Icon = CATEGORY_ICONS[n];
              return (
                <button key={n} type="button" title={n} onClick={() => setForm({ ...form, icon: n })}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${form.icon === n ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                  <Icon className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </FormField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded" />
          Active (visible in the report form)
        </label>
      </form>
    </Modal>
  );
}

export default function AdminCategories() {
  const { user } = useAuth();
  const toast = useToast();
  const { reports, categories, categoriesLoading, categoriesError, reloadCategories } = useOutletContext();
  const [editing, setEditing] = useState(undefined); // undefined=closed, null=new, object=edit
  const [deleting, setDeleting] = useState(null);

  const confirmDelete = async () => {
    try {
      await deleteCategory(deleting.id);
      logAudit({ userId: user.id, action: 'category.deleted', entityType: 'category', entityId: deleting.id, details: { name: deleting.name } });
      toast.success(`Category "${deleting.name}" deleted.`);
      reloadCategories(true);
    } catch (e) {
      toast.error(e.message);
      throw e;
    }
  };

  const toggle = async (c) => {
    try {
      await updateCategory(c.id, { is_active: !c.is_active });
      logAudit({ userId: user.id, action: 'category.updated', entityType: 'category', entityId: c.id, details: { name: c.name, is_active: !c.is_active } });
      toast.success(`"${c.name}" ${c.is_active ? 'deactivated' : 'activated'}.`);
      reloadCategories(true);
    } catch (e) {
      toast.error(e.message || 'Could not update the category.');
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Categories</h3>
            <p className="text-xs text-slate-400 mt-0.5">Shown in the report form for reporters.</p>
          </div>
          <Button onClick={() => setEditing(null)}><Plus className="w-4 h-4" /> New category</Button>
        </div>

        {categoriesLoading ? <ListSkeleton rows={4} /> : categoriesError ? <ErrorState message={categoriesError} onRetry={reloadCategories} /> :
          !categories.length ? <EmptyState icon={Tags} title="No categories yet" description="Create one so reporters can classify their issues." /> : (
          <div className="space-y-3">
            {categories.map((c) => {
              const Icon = getCategoryIcon(c.icon);
              const used = reports.filter((r) => r.category_id === c.id).length;
              return (
                <div key={c.id} className="p-4 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center shrink-0"><Icon className="w-5 h-5" /></div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                        {c.name}
                        {!c.is_active && <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded uppercase">Inactive</span>}
                      </p>
                      <p className="text-xs text-slate-400 truncate">{c.description || 'No description'} • {used} report{used === 1 ? '' : 's'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" variant="secondary" onClick={() => toggle(c)}>{c.is_active ? 'Deactivate' : 'Activate'}</Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditing(c)}><Pencil className="w-3.5 h-3.5" /> Edit</Button>
                    <Button size="sm" variant="ghostDanger" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editing !== undefined && <CategoryForm category={editing} onClose={() => setEditing(undefined)} onSaved={() => reloadCategories(true)} />}
      {deleting && (
        <ConfirmDialog title="Delete category?" message={`"${deleting.name}" will be removed. Categories used by existing reports can't be deleted — deactivate them instead.`}
          confirmLabel="Delete" onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
      )}
    </>
  );
}
