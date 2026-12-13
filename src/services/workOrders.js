import { supabase, unwrap } from '../utils/supabaseClient';
import { normalizeWorkOrder } from './normalize';

const WORK_ORDER_SELECT = `
  *,
  assignee:users!work_orders_assigned_to_fkey(id, full_name, email),
  assigner:users!work_orders_assigned_by_fkey(id, full_name),
  report:reports(
    *,
    category:categories(id, name, icon),
    reporter:users!reports_reporter_id_fkey(id, full_name, email)
  ),
  resolution(id, notes, proof_url, resolved_at,
    resolver:users!resolution_resolved_by_fkey(id, full_name))
`;

export async function fetchWorkOrders({ staffId } = {}) {
  let q = supabase.from('work_orders').select(WORK_ORDER_SELECT).order('assigned_at', { ascending: false });
  if (staffId) q = q.eq('assigned_to', staffId);
  return unwrap(await q).map(normalizeWorkOrder);
}

/** Creates the work order, or reassigns it if the report already has one. */
export async function assignReport({ reportId, staffId, adminId, instructions, dueDate }) {
  return unwrap(
    await supabase
      .from('work_orders')
      .upsert(
        {
          report_id: reportId,
          assigned_to: staffId,
          assigned_by: adminId,
          instructions: instructions || null,
          due_date: dueDate || null,
          assigned_at: new Date().toISOString(),
        },
        { onConflict: 'report_id' }
      )
      .select('id')
      .single()
  );
}

export async function updateWorkOrderStatus(id, status) {
  unwrap(await supabase.from('work_orders').update({ status }).eq('id', id));
}

export async function resolveWorkOrder({ workOrderId, userId, notes, proofUrl }) {
  unwrap(
    await supabase.from('resolution').upsert(
      {
        work_order_id: workOrderId,
        resolved_by: userId,
        notes,
        proof_url: proofUrl || null,
        resolved_at: new Date().toISOString(),
      },
      { onConflict: 'work_order_id' }
    )
  );
  // DB trigger stamps completed_at and syncs reports.status
  unwrap(await supabase.from('work_orders').update({ status: 'Resolved' }).eq('id', workOrderId));
}
