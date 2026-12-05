import { useState } from 'react'
import { CheckCircle2, LocateFixed, MapPin, Phone, ShieldCheck, User } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { requestGuestLocation } from '../../lib/location'
import type { GuestCheckIn, GuestLocation } from '../../types/ordering'

type Props = {
  tableId: string
  tableNumber: string
  onComplete: (checkIn: GuestCheckIn) => void
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1)
  }
  return digits
}

export default function GuestCheckInGate({ tableId, tableNumber, onComplete }: Props) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState<GuestLocation | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const handleVerifyLocation = async () => {
    setLocating(true)
    setLocationError(null)
    setFormError(null)
    try {
      const coords = await requestGuestLocation()
      setLocation(coords)
    } catch (error) {
      setLocation(null)
      setLocationError(
        error instanceof Error ? error.message : 'Unable to verify your location.'
      )
    } finally {
      setLocating(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const trimmedName = name.trim()
    if (trimmedName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).')
      return
    }

    const normalizedPhone = normalizePhone(phone)
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      setFormError('Please enter a valid 10-digit WhatsApp phone number.')
      return
    }

    if (!location) {
      setFormError('Please turn on your location and verify it before opening the menu.')
      return
    }

    onComplete({
      tableId,
      tableNumber,
      name: trimmedName,
      phone: normalizedPhone,
      location,
      checkedInAt: new Date().toISOString(),
    })
  }

  return (
    <section className="checkin-gate-wrap" aria-label="Guest check-in">
      <div className="checkin-card">
        <div className="checkin-head">
          <span className="eyebrow">
            {restaurantConfig.shortName} {restaurantConfig.tagline} · {restaurantConfig.city}
          </span>
          <div className="checkin-table-pill">
            <MapPin size={14} aria-hidden="true" />
            <span>Dining at Table {tableNumber}</span>
          </div>
          <h1>Welcome to {restaurantConfig.name}</h1>
          <p>
            Please enter your details and turn on your location to unlock the menu for Table{' '}
            {tableNumber}. Your WhatsApp number is used to send your bill when your meal is served.
          </p>
        </div>

        <form className="checkin-form" onSubmit={handleSubmit} noValidate>
          <label className="checkin-field">
            <span>
              <User size={14} aria-hidden="true" /> Your Name
            </span>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your full name"
              maxLength={60}
              autoComplete="name"
              required
            />
          </label>

          <label className="checkin-field">
            <span>
              <Phone size={14} aria-hidden="true" /> WhatsApp Number
            </span>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              maxLength={15}
              autoComplete="tel"
              required
            />
          </label>

          <div className="checkin-location-box">
            <div className="checkin-location-top">
              <div>
                <strong>
                  <LocateFixed size={14} aria-hidden="true" /> Location Verification
                </strong>
                <small>
                  {location
                    ? `Verified (${location.accuracyMeters ? `±${location.accuracyMeters}m` : 'GPS active'})`
                    : 'Required to confirm you are dining at the restaurant'}
                </small>
              </div>
              <button
                type="button"
                className={`checkin-loc-btn ${location ? 'is-verified' : ''}`}
                onClick={handleVerifyLocation}
                disabled={locating}
              >
                {locating ? (
                  'Verifying...'
                ) : location ? (
                  <>
                    <CheckCircle2 size={15} aria-hidden="true" /> Verified
                  </>
                ) : (
                  <>
                    <LocateFixed size={15} aria-hidden="true" /> Turn On Location
                  </>
                )}
              </button>
            </div>
            {locationError && (
              <p className="checkin-error" role="alert">
                {locationError}
              </p>
            )}
          </div>

          {formError && (
            <p className="checkin-error" role="alert">
              {formError}
            </p>
          )}

          <button type="submit" className="checkin-submit-btn">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>Verify &amp; Open Menu</span>
          </button>
        </form>
      </div>
    </section>
  )
}
