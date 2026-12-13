import { useCallback, useMemo, useState } from 'react';

const INITIAL = { search: '', status: 'All', priority: 'All', category: 'All', assignment: 'All', assignee: 'All' };

/**
 * Generic client-side filtering.
 * accessors: { text(item)->string, status?, priority?, category?, assignment?, assignee? }
 */
export function useListFilters(items, accessors) {
  const [filters, setFilters] = useState(INITIAL);

  const setFilter = useCallback((key, value) => setFilters((f) => ({ ...f, [key]: value })), []);
  const reset = useCallback(() => setFilters(INITIAL), []);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const a = accessors;
    return (items || []).filter((item) => {
      for (const key of ['status', 'priority', 'category', 'assignment', 'assignee']) {
        if (filters[key] !== 'All' && a[key] && String(a[key](item) ?? '') !== String(filters[key])) return false;
      }
      return !q || a.text(item).toLowerCase().includes(q);
    });
  }, [items, filters, accessors]);

  const isFiltered = Object.keys(INITIAL).some((k) => filters[k] !== INITIAL[k]);
  return { filters, setFilter, reset, filtered, isFiltered };
}

export const reportAccessors = {
  text: (r) => [r.report_code, r.title, r.location, r.description, r.category?.name, r.reporter?.full_name, r.work_order?.assignee?.full_name].filter(Boolean).join(' '),
  status: (r) => r.status,
  priority: (r) => r.priority,
  category: (r) => r.category_id,
  assignment: (r) => (r.work_order ? 'assigned' : 'unassigned'),
  assignee: (r) => r.work_order?.assigned_to,
};

export const workOrderAccessors = {
  text: (w) => [w.report?.report_code, w.report?.title, w.report?.location, w.report?.category?.name, w.assignee?.full_name, w.instructions].filter(Boolean).join(' '),
  status: (w) => w.status,
  priority: (w) => w.report?.priority,
  assignee: (w) => w.assigned_to,
};
