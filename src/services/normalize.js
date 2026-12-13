// PostgREST returns one-to-one embeds as an object, but older configs may return arrays.
const one = (x) => (Array.isArray(x) ? x[0] ?? null : x ?? null);

export function normalizeWorkOrder(wo) {
  if (!wo) return null;
  return { ...wo, resolution: one(wo.resolution) };
}

export function normalizeReport(r) {
  return { ...r, work_order: normalizeWorkOrder(one(r.work_order)) };
}

/** Shape a work order (with nested report) like a report, so shared components can render it. */
export function workOrderToReport(wo) {
  const { report, ...rest } = wo;
  return { ...report, work_order: rest };
}
