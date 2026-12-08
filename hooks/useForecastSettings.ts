'use client'

import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'
import { cleanForecastSettings, DEFAULT_FORECAST, type ForecastSettings } from '@/lib/forecast'

async function readProfile(): Promise<ForecastSettings> {
  const supabase = createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError
  if (!user) throw new Error('Connexion requise')
  const { data, error } = await supabase.from('finance_forecast_profiles')
    .select('settings').eq('user_id', user.id).maybeSingle()
  if (error) throw error
  return cleanForecastSettings((data?.settings ?? {}) as Partial<ForecastSettings>)
}
export function useForecastSettings() {
  const { data, error, isLoading, mutate } = useSWR<ForecastSettings>('finance-forecast-profile', readProfile)
  async function save(settings: ForecastSettings) {
    const cleaned = cleanForecastSettings(settings)
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError) throw authError
    if (!user) throw new Error('Connexion requise')
    const { error } = await supabase.from('finance_forecast_profiles')
      .upsert({ user_id: user.id, settings: cleaned, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
    if (error) throw error
    await mutate(cleaned, { revalidate: false })
  }
  return { settings: data ?? DEFAULT_FORECAST, isLoading, error, save }
}
