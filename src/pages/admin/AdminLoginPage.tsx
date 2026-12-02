import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Lock } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'

type Props = {
  onLogin: (displayName: string) => void
}

export default function AdminLoginPage({ onLogin }: Props) {
  const [name, setName] = useState('Owner (Demo)')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onLogin(name)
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

        <h1>Owner Dashboard</h1>
        <p className="demo-login-sub">Sign in to manage orders, approvals, menu &amp; billing.</p>

        <div className="demo-warning-box" role="note">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <strong>Local Demo Login Only</strong>
            <p>
              This is a local development demo login stored only in browser session memory. Do not
              treat this as production authentication; Supabase Auth will replace it later.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="demo-login-form">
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

          <button type="submit" className="btn-primary btn-full">
            <Lock size={15} aria-hidden="true" /> Enter Owner Dashboard (Demo)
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
