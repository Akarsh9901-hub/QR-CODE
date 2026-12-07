import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { DemoRole, DemoSession } from '../types/ordering'

const DEMO_SESSION_KEY = 'dhrutis_demo_owner_session_v1'

export type StaffSession = {
  role: DemoRole
  displayName: string
  email?: string
  signedInAt: string
  isDemoOnly: boolean
}

function loadDemoSession(): DemoSession | null {
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as DemoSession
    return parsed && parsed.isDemoOnly ? parsed : null
  } catch {
    return null
  }
}

function mapSupabaseUser(user: {
  email?: string
  user_metadata?: Record<string, unknown>
  last_sign_in_at?: string
}): StaffSession {
  const rawRole = user.user_metadata?.role
  const role: DemoRole = rawRole === 'kitchen' ? 'kitchen' : 'owner'
  const metaName =
    typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name
      : typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : null

  return {
    role,
    displayName: metaName || user.email || (role === 'kitchen' ? 'Kitchen Staff' : 'Owner'),
    email: user.email,
    signedInAt: user.last_sign_in_at || new Date().toISOString(),
    isDemoOnly: false,
  }
}

export function useStaffAuth() {
  const [session, setSession] = useState<StaffSession | null>(() =>
    isSupabaseConfigured ? null : loadDemoSession()
  )
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session?.user ? mapSupabaseUser(data.session.user) : null)
      setLoading(false)
    })

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession?.user ? mapSupabaseUser(nextSession.user) : null)
      setLoading(false)
    })

    return () => {
      mounted = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase Auth is not configured.')
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      throw new Error(error.message)
    }
    if (!data.user) {
      throw new Error('Sign in failed. Please check your credentials.')
    }
    const mapped = mapSupabaseUser(data.user)
    setSession(mapped)
    return mapped
  }, [])

  const signInDemo = useCallback((displayName = 'Owner (Local Demo)') => {
    const nextSession: DemoSession = {
      role: 'owner',
      displayName: displayName.trim() || 'Owner (Local Demo)',
      signedInAt: new Date().toISOString(),
      isDemoOnly: true,
    }
    try {
      window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(nextSession))
    } catch {
      // Ignore storage errors
    }
    setSession(nextSession)
    return nextSession
  }, [])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut()
    }
    try {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY)
    } catch {
      // Ignore storage errors
    }
    setSession(null)
  }, [])

  return {
    session,
    loading,
    isAuthenticated: session !== null,
    isCloudAuth: isSupabaseConfigured,
    signInWithPassword,
    signInDemo,
    signOut,
  }
}
