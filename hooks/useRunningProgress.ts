'use client'

import { useEffect, useMemo, useState } from 'react'
import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'

export type RunStatus = 'planned' | 'completed' | 'skipped'

export interface RunningProgress {
  session_key: string
  status: RunStatus
  override_date: string | null
  override_title: string | null
  override_details: string | null
  override_pace: string | null
  override_distance_km: number | null
  actual_distance_km: number | null
  actual_pace: string | null
  rpe: number | null
  notes: string | null
  updated_at?: string
}

export type RunUpdate = Omit<RunningProgress, 'session_key' | 'updated_at'>

const FIELDS = 'session_key,status,override_date,override_title,override_details,override_pace,override_distance_km,actual_distance_km,actual_pace,rpe,notes,updated_at'

export function useRunningProgress() {
  const supabase = useMemo(() => createClient(), [])
  const [userId, setUserId] = useState<string | null>(null)
  const [authError, setAuthError] = useState<Error | null>(null)

  useEffect(() => {
    let active = true
    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return
      if (error || !data.user) setAuthError(error ?? new Error('Connexion requise'))
      else setUserId(data.user.id)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user.id) {
        setUserId(session.user.id)
        setAuthError(null)
      } else {
        setUserId(null)
      }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, [supabase])

  const { data, error, isLoading, mutate } = useSWR<RunningProgress[]>(
    userId ? ['sport-running-sessions', userId] : null,
    async () => {
      if (!userId) return []
      const { data: rows, error: readError } = await supabase.from('sport_running_sessions')
        .select(FIELDS).eq('user_id', userId)
      if (readError) throw readError
      return (rows ?? []) as RunningProgress[]
    },
    { revalidateOnFocus: true, refreshInterval: 60000 },
  )

  async function save(sessionKey: string, value: RunUpdate) {
    if (!userId) throw new Error('Connexion requise pour enregistrer ta séance.')
    const { error: saveError } = await supabase.from('sport_running_sessions')
      .upsert({
        user_id: userId,
        session_key: sessionKey,
        status: value.status,
        override_date: value.override_date,
        override_title: value.override_title,
        override_details: value.override_details,
        override_pace: value.override_pace,
        override_distance_km: value.override_distance_km,
        actual_distance_km: value.actual_distance_km,
        actual_pace: value.actual_pace,
        rpe: value.rpe,
        notes: value.notes,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,session_key' })
    if (saveError) throw saveError
    await mutate()
  }

  return {
    entries: data ?? [],
    isLoading: !userId && !authError || isLoading,
    error: authError ?? error,
    save,
  }
}
