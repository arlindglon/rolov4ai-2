import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// Server-side Supabase client with service_role key (bypasses RLS)
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})

// Session table row type
export interface SessionRow {
  id: string
  session_name: string
  history: string
  history_entries: string
  bankroll: number
  starting_bankroll: number
  unique_id_counter: number
  win_rate_stats: string
  total_spins: number
  created_at: string
  updated_at: string
}
