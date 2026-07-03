"use client"
import { supabase } from './supabase'

export type NovoSession = {
  userId: string
  email: string
  fullName: string
}

export type AuthResult =
  | { ok: true }
  | { ok: false; error: string }

const SESSION_KEY = 'novo_session'
const SESSION_TTL = 24 * 60 * 60 * 1000 // 24 hours

type StoredSession = NovoSession & { ts: number }

// ── Session helpers ────────────────────────────────────────────────────────
// userId ALWAYS comes from the verified Supabase JWT (auth.getUser).
// localStorage only caches the display name for fast rendering.

export async function getSession(): Promise<NovoSession | null> {
  if (typeof window === 'undefined') return null
  try {
    // Primary verification: confirm the JWT with Supabase's auth server
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) {
      localStorage.removeItem(SESSION_KEY)
      return null
    }
    // Display data from localStorage (non-sensitive — userId is never read from here)
    let fullName: string = (user.user_metadata?.full_name as string) ?? user.email ?? ''
    try {
      const raw = localStorage.getItem(SESSION_KEY)
      if (raw) {
        const stored: StoredSession = JSON.parse(raw)
        if (stored.fullName) fullName = stored.fullName
      }
    } catch { /* ignore parse errors */ }
    return { userId: user.id, email: user.email ?? '', fullName }
  } catch {
    return null
  }
}

function saveSession(s: NovoSession): void {
  const stored: StoredSession = { ...s, ts: Date.now() }
  localStorage.setItem(SESSION_KEY, JSON.stringify(stored))
}

export async function logOut(): Promise<void> {
  localStorage.removeItem(SESSION_KEY)
  await supabase.auth.signOut()
}

// ── Auth actions ──────────────────────────────────────────────────────────

export async function signUp(params: {
  fullName: string
  phone: string
  email: string
  password: string
}): Promise<AuthResult> {
  const { error } = await supabase.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        phone: params.phone.trim(),
      },
    },
  })
  if (error) return { ok: false, error: error.message }
  return { ok: true }
}

export async function logIn(params: {
  email: string
  password: string
}): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim().toLowerCase(),
    password: params.password,
  })
  if (error) {
    const msg = error.message.toLowerCase()
    if (msg.includes('confirm') || msg.includes('not confirmed') || msg.includes('verified')) {
      return { ok: false, error: 'Please confirm your email first. Check your inbox for the link we sent.' }
    }
    return { ok: false, error: 'Incorrect email or password.' }
  }
  if (!data.user) return { ok: false, error: 'Login failed. Please try again.' }

  saveSession({
    userId: data.user.id,
    email: data.user.email ?? '',
    fullName: (data.user.user_metadata?.full_name as string) ?? '',
  })
  return { ok: true }
}
