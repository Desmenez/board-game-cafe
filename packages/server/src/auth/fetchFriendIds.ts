import { getSupabaseAdmin } from './index.js';

/**
 * User ids with an accepted friendship with `userId`.
 * Returns an empty set when Supabase is not configured or the query fails.
 */
export async function fetchAcceptedFriendIds(userId: string): Promise<Set<string>> {
  const ids = new Set<string>();
  const admin = getSupabaseAdmin();
  if (!admin) return ids;
  try {
    const { data, error } = await admin
      .from('friendships')
      .select('requester_id, addressee_id')
      .eq('status', 'accepted')
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
    if (error) {
      console.error('fetchAcceptedFriendIds', error);
      return ids;
    }
    for (const row of data ?? []) {
      const other = row.requester_id === userId ? row.addressee_id : row.requester_id;
      if (typeof other === 'string') ids.add(other);
    }
  } catch (err) {
    console.error('fetchAcceptedFriendIds', err);
  }
  return ids;
}
