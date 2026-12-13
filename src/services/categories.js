import { supabase, unwrap } from '../utils/supabaseClient';

function friendly(error) {
  if (error?.code === '23505') return new Error('A category with that name already exists.');
  if (error?.code === '23503') return new Error('This category is used by existing reports. Deactivate it instead of deleting.');
  return error;
}

export async function fetchCategories({ activeOnly = false } = {}) {
  let q = supabase.from('categories').select('*').order('name');
  if (activeOnly) q = q.eq('is_active', true);
  return unwrap(await q);
}

export async function createCategory(payload) {
  const { data, error } = await supabase.from('categories').insert(payload).select().single();
  if (error) throw friendly(error);
  return data;
}

export async function updateCategory(id, patch) {
  const { data, error } = await supabase.from('categories').update(patch).eq('id', id).select().single();
  if (error) throw friendly(error);
  return data;
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw friendly(error);
}
