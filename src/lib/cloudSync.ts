import { isSupabaseConfigured, supabase } from './supabase'

export type SyncKey = 'orders' | 'tables' | 'settings' | 'service_requests'

type SyncRow = {
  key: SyncKey
  payload: unknown
  updated_at: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const syncClient = supabase as any

export async function fetchCloudState<T>(key: SyncKey): Promise<T | null> {
  if (!isSupabaseConfigured || !syncClient) return null
  try {
    const { data, error } = await syncClient
      .from('dhrutis_sync_state')
      .select('payload')
      .eq('key', key)
      .maybeSingle()

    if (error || !data) return null
    return data.payload as T
  } catch {
    return null
  }
}

export async function pushCloudState(key: SyncKey, payload: unknown): Promise<void> {
  if (!isSupabaseConfigured || !syncClient) return
  try {
    await syncClient.from('dhrutis_sync_state').upsert(
      {
        key,
        payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )
  } catch {
    // Keep localStorage functional even if network fails
  }
}

export function subscribeCloudState(
  onUpdate: (key: SyncKey, payload: unknown) => void
): () => void {
  if (!isSupabaseConfigured || !supabase) return () => {}

  const channel = supabase
    .channel('dhrutis-realtime-sync')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'dhrutis_sync_state',
      },
      payload => {
        const row = (payload.new || payload.old) as Partial<SyncRow> | undefined
        if (row?.key && row.payload !== undefined) {
          onUpdate(row.key, row.payload)
        }
      }
    )
    .subscribe()

  return () => {
    void supabase?.removeChannel(channel)
  }
}
