import { supabase, unwrap } from '../utils/supabaseClient';
import { ROLES } from '../utils/constants';

const ACCOUNT_ROLES = [ROLES.STAFF, ROLES.ADMIN];
// Only these columns are ever requested for the account list. Reporter contact
// details and cost estimates are never part of this query.
const ACCOUNT_COLUMNS = 'id, full_name, email, role';

export async function fetchStaff() {
  return unwrap(
    await supabase
      .from('users')
      .select('id, full_name, email, role')
      .eq('role', ROLES.STAFF)
      .order('full_name')
  );
}

/**
 * Maintenance Staff and Administrator accounts for the admin settings page.
 * `activeKnown` is false until settings.sql adds users.is_active.
 */
export async function fetchAccounts() {
  const withFlag = await supabase
    .from('users')
    .select(`${ACCOUNT_COLUMNS}, is_active`)
    .in('role', ACCOUNT_ROLES)
    .order('role')
    .order('full_name');

  if (!withFlag.error) {
    return {
      activeKnown: true,
      accounts: (withFlag.data || []).map((u) => ({ ...u, is_active: u.is_active !== false })),
    };
  }

  const plain = await supabase
    .from('users')
    .select(ACCOUNT_COLUMNS)
    .in('role', ACCOUNT_ROLES)
    .order('role')
    .order('full_name');

  return {
    activeKnown: false,
    accounts: unwrap(plain).map((u) => ({ ...u, is_active: true })),
  };
}

/** True / false when users.is_active can be read, null when the column is not there yet. */
export async function fetchAccountActive(id) {
  const { data, error } = await supabase.from('users').select('id, is_active').eq('id', id).maybeSingle();
  if (error) return null;
  return data ? data.is_active !== false : null;
}

function friendlyError(error, fallback) {
  if (error?.code === 'PGRST202' || error?.code === '42883') {
    return 'This action is not enabled in the database yet. Run settings.sql once in Supabase, then try again.';
  }
  if (error?.code === '42501') {
    return 'The database did not allow this change. Run settings.sql once in Supabase, then try again.';
  }
  return error?.message || fallback;
}

/** Creates a Maintenance Staff or Administrator account through fixitph_create_account(). */
export async function createAccount({ fullName, email, password, role }) {
  const { data, error } = await supabase.rpc('fixitph_create_account', {
    p_full_name: fullName,
    p_email: email,
    p_password: password,
    p_role: role,
  });
  if (error) throw new Error(friendlyError(error, 'Could not create the account.'));
  return Array.isArray(data) ? data[0] : data;
}

/** Lets a signed-in staff member or admin change their own password. */
export async function changePassword({ userId, currentPassword, newPassword }) {
  const { error } = await supabase.rpc('fixitph_change_password', {
    p_user_id: userId,
    p_current_password: currentPassword,
    p_new_password: newPassword,
  });
  if (error) throw new Error(friendlyError(error, 'Could not update the password.'));
  return true;
}

/** Activates or deactivates an account. The account and its history are kept. */
export async function setAccountActive(id, active) {
  const { error } = await supabase.from('users').update({ is_active: active }).eq('id', id);
  if (error) throw new Error(friendlyError(error, 'Could not update the account.'));
}
