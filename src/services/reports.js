import { supabase, unwrap } from '../utils/supabaseClient';
import { startOfMonthISO } from '../utils/format';
import { normalizeReport } from './normalize';

// Public columns only: reporter_name and contact_number are deliberately absent, so
// community lists, cards and the guest detail modal never even receive them.
const PUBLIC_COLUMNS = `
  id, report_code, reporter_id, category_id, title, description, location,
  priority, status, image_url, resolved_at, created_at, updated_at
`;
// Added only for signed-in Administrator / Maintenance Staff sessions.
const CONTACT_COLUMNS = 'reporter_name, contact_number';
// Automatic cost estimate + suggested materials (see utils/estimator.js).
const ESTIMATE_COLUMNS = 'estimated_cost, needed_materials';

const WORK_ORDER_EMBED = `
  work_order:work_orders(
    id, status, instructions, due_date, assigned_at, started_at, completed_at, assigned_to,
    assignee:users!work_orders_assigned_to_fkey(id, full_name),
    resolution(id, notes, proof_url, resolved_at,
      resolver:users!resolution_resolved_by_fkey(id, full_name))
  )
`;

/** Column list for a report query. Contact details and the reporter profile are staff-only. */
function reportSelect(canSeeContact, withEstimate = true) {
  return [
    canSeeContact ? `${PUBLIC_COLUMNS}, ${CONTACT_COLUMNS}` : PUBLIC_COLUMNS,
    withEstimate ? ESTIMATE_COLUMNS : null,
    'category:categories(id, name, icon)',
    canSeeContact ? 'reporter:users!reports_reporter_id_fkey(id, full_name)' : null,
    WORK_ORDER_EMBED,
  ]
    .filter(Boolean)
    .join(',\n');
}

/**
 * True when schema.sql has not added estimated_cost / needed_materials yet.
 * The app then keeps working without the estimate instead of failing the request.
 */
function isMissingEstimateColumns(error) {
  if (!error) return false;
  if (error.code === '42703') return true;
  const text = `${error.message || ''} ${error.details || ''} ${error.hint || ''}`;
  return /estimated_cost|needed_materials/i.test(text) && /column|schema cache/i.test(text);
}

/** Copy of an insert/update payload without the estimate fields. */
function withoutEstimate(payload) {
  const copy = { ...payload };
  delete copy.estimated_cost;
  delete copy.needed_materials;
  return copy;
}

/**
 * Reports for the community portal (no contact details) or the admin dashboard
 * (`canSeeContact: true`, which adds reporter_name and contact_number).
 */
export async function fetchReports({ reporterId, canSeeContact = false } = {}) {
  const query = (withEstimate) => {
    let q = supabase
      .from('reports')
      .select(reportSelect(canSeeContact, withEstimate))
      .order('created_at', { ascending: false });
    if (reporterId) q = q.eq('reporter_id', reporterId);
    return q;
  };

  let result = await query(true);
  if (result.error && isMissingEstimateColumns(result.error)) result = await query(false);
  return unwrap(result).map(normalizeReport);
}

export async function createReport(payload) {
  const attempt = (body) =>
    supabase.from('reports').insert(body).select('id, report_code, title').single();

  let result = await attempt(payload);
  if (result.error && isMissingEstimateColumns(result.error)) result = await attempt(withoutEstimate(payload));
  return unwrap(result);
}

export async function updateReport(id, patch) {
  const attempt = (body) => supabase.from('reports').update(body).eq('id', id).select('id').single();

  let result = await attempt(patch);
  if (result.error && isMissingEstimateColumns(result.error)) result = await attempt(withoutEstimate(patch));
  return unwrap(result);
}

export async function deleteReport(id) {
  unwrap(await supabase.from('reports').delete().eq('id', id));
}

/** Active (not yet resolved) reports, used for the similar-issue notice in the report form. */
export async function fetchActiveReports() {
  return unwrap(
    await supabase
      .from('reports')
      .select('id, report_code, title, location, status, category_id, created_at')
      .neq('status', 'Resolved')
      .order('created_at', { ascending: false })
      .limit(100)
  );
}

const isStatusValueError = (error) => {
  const code = error?.code || '';
  return code === '23514' || code === '22P02' || /invalid input value for enum|violates check constraint/i.test(error?.message || '');
};

/**
 * Sends a resolved report back for another look.
 * Prefers the dedicated "Reopened" status and falls back to "In Progress" when the
 * database status list predates it (run the SQL in schema.sql to enable it).
 * The resolution row is kept, so the previous AFTER photo stays as evidence.
 */
export async function reopenReport({ report, reason = '' }) {
  const workOrder = report?.work_order;

  // Put the crew back to work first; the DB trigger syncs reports.status from work orders.
  if (workOrder?.id) {
    unwrap(
      await supabase
        .from('work_orders')
        .update({ status: 'In Progress', completed_at: null })
        .eq('id', workOrder.id)
    );
  }

  const attempt = async (status) =>
    await supabase
      .from('reports')
      .update({ status, resolved_at: null })
      .eq('id', report.id)
      .select('id, status')
      .single();

  let result = await attempt('Reopened');
  if (result.error && isStatusValueError(result.error)) result = await attempt('In Progress');

  const updated = unwrap(result);
  if (reason) console.info(`Report ${report.report_code || report.id} reopened: ${reason}`);
  return updated;
}

/** Community-wide count (all reporters) of reports resolved this month. */
export async function fetchResolvedThisMonthCount() {
  const { count, error } = await supabase
    .from('reports')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'Resolved')
    .gte('resolved_at', startOfMonthISO());
  if (error) throw error;
  return count ?? 0;
}
