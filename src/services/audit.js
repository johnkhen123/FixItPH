import { supabase, unwrap } from '../utils/supabaseClient';

/** Fire-and-forget audit entry. Never throws, so it can't break the main action. */
export async function logAudit({ userId, action, entityType = null, entityId = null, details = {} }) {
  try {
    const { error } = await supabase.from('audit_logs').insert({
      user_id: userId ?? null,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      details,
    });
    if (error) console.warn('Audit log failed:', error.message);
  } catch (e) {
    console.warn('Audit log failed:', e);
  }
}

/** Recent "still not fixed" requests and admin reopen actions (newest first). */
export async function fetchReopenRequests(limit = 60) {
  return unwrap(
    await supabase
      .from('audit_logs')
      .select('id, action, entity_id, details, created_at, user:users!audit_logs_user_id_fkey(id, full_name, role)')
      .in('action', ['report.reopen_requested', 'report.reopened'])
      .order('created_at', { ascending: false })
      .limit(limit)
  );
}

export async function fetchAuditLogs(limit = 300) {
  return unwrap(
    await supabase
      .from('audit_logs')
      .select('*, user:users!audit_logs_user_id_fkey(id, full_name, role)')
      .order('created_at', { ascending: false })
      .limit(limit)
  );
}
