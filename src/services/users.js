import { supabase, unwrap } from '../utils/supabaseClient';
import { ROLES } from '../utils/constants';

export async function fetchStaff() {
  return unwrap(
    await supabase
      .from('users')
      .select('id, full_name, email, role')
      .eq('role', ROLES.STAFF)
      .order('full_name')
  );
}
