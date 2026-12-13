import { supabase, unwrap } from '../utils/supabaseClient';

const REACTION_SELECT = 'id, report_id, reaction_type, voter_key';

/** Every reaction row — counts are derived client-side so all lists share one request. */
export async function fetchReactionRows() {
  return unwrap(await supabase.from('report_reactions').select(REACTION_SELECT));
}

/** Inserts the voter's reaction, or changes it if this voter already reacted (unique report_id + voter_key). */
export async function saveReaction({ reportId, voterKey, type }) {
  return unwrap(
    await supabase
      .from('report_reactions')
      .upsert(
        { report_id: reportId, voter_key: voterKey, reaction_type: type },
        { onConflict: 'report_id,voter_key' }
      )
      .select('id')
      .single()
  );
}

/** Removes the voter's reaction from a report (toggle off). */
export async function removeReaction({ reportId, voterKey }) {
  unwrap(
    await supabase
      .from('report_reactions')
      .delete()
      .match({ report_id: reportId, voter_key: voterKey })
  );
}
