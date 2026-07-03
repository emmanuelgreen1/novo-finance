import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

function isValidUrl(u: string | undefined): boolean {
  if (!u || u.includes('YOUR_PROJECT') || u.includes('placeholder')) return false
  try { return new URL(u).protocol === 'https:' } catch { return false }
}

function isValidKey(k: string | undefined): boolean {
  if (!k || k.includes('YOUR_ANON') || k.includes('placeholder')) return false
  return k.length > 10
}

export const supabaseConfigured = isValidUrl(url) && isValidKey(key)
export let supabaseInitError: string | null = null

let _client: SupabaseClient | null = null

if (supabaseConfigured) {
  try {
    _client = createBrowserClient(url!, key!)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    supabaseInitError = msg
    console.error('[Novo] Supabase createBrowserClient failed:', msg)
  }
} else {
  const missing = []
  if (!isValidUrl(url))  missing.push('NEXT_PUBLIC_SUPABASE_URL')
  if (!isValidKey(key))  missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  supabaseInitError = missing.length
    ? `Missing env vars: ${missing.join(', ')}`
    : 'Supabase not configured'
}

const noopAuth = {
  getSession:              () => Promise.resolve({ data: { session: null }, error: null }),
  signOut:                 () => Promise.resolve({ error: null }),
  signUp:                  () => Promise.resolve({ data: null, error: { message: 'Supabase not initialised' } }),
  signInWithPassword:      () => Promise.resolve({ data: null, error: { message: 'Supabase not initialised' } }),
  exchangeCodeForSession:  () => Promise.resolve({ data: null, error: { message: 'Supabase not initialised' } }),
  verifyOtp:               () => Promise.resolve({ data: null, error: { message: 'Supabase not initialised' } }),
  onAuthStateChange:       () => ({ data: { subscription: { unsubscribe: () => {} } } }),
}

const noopHandler: ProxyHandler<object> = {
  get(_t, prop) {
    if (prop === 'from') return () => noopProxy
    if (prop === 'auth')  return noopAuth
    return () => Promise.resolve({ data: null, error: { message: 'Supabase not initialised' } })
  },
}
const noopProxy = new Proxy({}, noopHandler) as unknown as SupabaseClient

export const supabase: SupabaseClient = _client ?? noopProxy
export const isSupabaseReady = _client !== null

export type Profile = {
  id: string
  full_name: string
  phone: string | null
  created_at: string
}

export type Wallet = {
  id: string
  user_id: string
  balance: number
  account_number: string
}

export type Transaction = {
  id: string
  sender_id: string | null
  receiver_id: string | null
  amount: number
  type: 'send' | 'receive' | 'savings' | 'bills'
  status: string
  description: string | null
  created_at: string
}

export type SavingsVault = {
  id: string
  user_id: string
  name: string
  target_amount: number
  current_amount: number
  interest_rate: number
  created_at: string
}
