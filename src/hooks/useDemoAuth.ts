import { useCallback, useState } from 'react'
import type { DemoSession } from '../types/ordering'

const DEMO_SESSION_KEY = 'dhrutis_demo_owner_session_v1'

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

/**
 * Local-only demo login helper.
 * Never stores passwords or secrets; meant strictly for local preview until Supabase Auth is wired.
 */
export function useDemoAuth() {
  const [session, setSession] = useState<DemoSession | null>(() => loadDemoSession())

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

  const signOutDemo = useCallback(() => {
    try {
      window.sessionStorage.removeItem(DEMO_SESSION_KEY)
    } catch {
      // Ignore storage errors
    }
    setSession(null)
  }, [])

  return {
    session,
    isAuthenticated: session !== null,
    signInDemo,
    signOutDemo,
  }
}
