import { validateAppState } from '@/lib/storage';
import { getSupabaseClient } from '@/lib/supabase';
import type { AppState } from '@/types/goals';

const TABLE_NAME = 'user_goal_states';

export interface CloudStateResult {
  state: AppState;
  updatedAt: string;
}

export async function fetchCloudState(
  userId: string
): Promise<CloudStateResult | null> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('state, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  const validated = validateAppState(data.state);
  if (!validated) {
    throw new Error('Cloud state failed format validation.');
  }

  return {
    state: validated,
    updatedAt:
      typeof data.updated_at === 'string'
        ? data.updated_at
        : new Date().toISOString(),
  };
}

export async function upsertCloudState(
  userId: string,
  state: AppState
): Promise<{ updatedAt: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const updatedAt = new Date().toISOString();

  const { error } = await supabase.from(TABLE_NAME).upsert(
    {
      user_id: userId,
      state,
      updated_at: updatedAt,
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    throw new Error(error.message);
  }

  return { updatedAt };
}
