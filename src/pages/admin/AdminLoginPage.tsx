import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Lock, Mail, ShieldCheck } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { isSupabaseConfigured } from '../../lib/supabase'

type Props = {
  title?: string
  subtitle?: string
  onDemoLogin: (displayName: string) => void
  onCloudLogin: (email: string, password: string) => Promise<unknown>
}

export default function AdminLoginPage({
  title = 'Owner Dashboard',
  subtitle = 'Sign in to manage orders, approvals, menu & billing.',
  onDemoLogin,
  onCloudLogin,
}: Props) {
  const [name, setName] = useState('Owner (Demo)')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!isSupabaseConfigured) {
      onDemoLogin(name)
      return
    }

    setSubmitting(true)
    try {
      await onCloudLogin(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="demo-login-page">
      <div className="demo-login-card">
        <div className="demo-login-brand">
          <span className="brand-mark">D</span>
          <div>
            <strong>{restaurantConfig.shortName}</strong>
            <small>{restaurantConfig.tagline}</small>
          </div>
        </div>

        <h1>{title}</h1>
        <p className="demo-login-sub">{subtitle}</p>

        {!isSupabaseConfigured ? (
          <div className="demo-warning-box" role="note">
            <AlertTriangle size={16} aria-hidden="true" />
            <div>
              <strong>Local Demo Login Only</strong>
              <p>
                Supabase is not configured in this environment. Using local browser session login.
              </p>
            </div>
          </div>
        ) : (
          <div
            className="demo-warning-box"
            role="note"
            style={{ background: 'rgba(23, 60, 48, 0.08)', borderColor: 'rgba(23, 60, 48, 0.25)' }}
          >
            <ShieldCheck size={16} aria-hidden="true" style={{ color: '#173C30' }} />
            <div>
              <strong style={{ color: '#173C30' }}>Staff Authentication Enabled</strong>
              <p style={{ color: '#4c453c' }}>
                Sign in with your Supabase staff email and password.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="demo-login-form">
          {!isSupabaseConfigured ? (
            <>
              <label htmlFor="demo-owner-name">Display Name</label>
              <input
                id="demo-owner-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Owner (Demo)"
                maxLength={50}
                required
              />
            </>
          ) : (
            <>
              <label htmlFor="staff-email">
                <Mail size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                Staff Email
              </label>
              <input
                id="staff-email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="owner@dhrutiscafe.com"
                autoComplete="email"
                required
              />

              <label htmlFor="staff-password">
                <Lock size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                required
              />
            </>
          )}

          {error && (
            <p style={{ color: '#b42318', fontSize: '12.5px', margin: '4px 0 0' }} role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary btn-full" disabled={submitting}>
            <Lock size={15} aria-hidden="true" />{' '}
            {submitting
              ? 'Signing in...'
              : isSupabaseConfigured
                ? `Sign In to ${title}`
                : 'Enter Owner Dashboard (Demo)'}
          </button>
        </form>

        <div className="demo-login-links">
          <Link to="/">
            <ArrowLeft size={14} /> Back to Customer Menu
          </Link>
          <Link to="/kitchen">Open Kitchen Display →</Link>
        </div>
      </div>
    </div>
  )
}
