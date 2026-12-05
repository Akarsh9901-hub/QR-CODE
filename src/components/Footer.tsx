import { Link } from 'react-router-dom'
import { Phone, MapPin, MessageCircle } from 'lucide-react'
import { restaurantConfig } from '../config/restaurant'

export default function Footer() {
  const whatsappUrl = restaurantConfig.whatsappNumber
    ? `https://wa.me/${restaurantConfig.whatsappNumber}?text=${encodeURIComponent(
        `Hello ${restaurantConfig.name}, I have a menu enquiry.`
      )}`
    : null

  return (
    <footer className="site-footer">
      <div className="footer-brand">
        {restaurantConfig.shortName} <span>{restaurantConfig.tagline}</span>
      </div>
      <p className="footer-address">
        <MapPin size={13} aria-hidden="true" /> {restaurantConfig.address}
      </p>
      <p className="footer-phones">
        <Phone size={13} aria-hidden="true" />
        <span>
          Call:{' '}
          {restaurantConfig.phones.map((phone, idx) => (
            <span key={phone}>
              <a href={`tel:${phone.replace(/\s+/g, '')}`}>{phone}</a>
              {idx < restaurantConfig.phones.length - 1 ? ' · ' : ''}
            </span>
          ))}
        </span>
      </p>
      {whatsappUrl && (
        <p className="footer-whatsapp">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={13} aria-hidden="true" /> WhatsApp Enquiry
          </a>
        </p>
      )}
      <small>
        © {new Date().getFullYear()} {restaurantConfig.name}. All rights reserved.
      </small>
      <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center', gap: '16px', fontSize: '12px', opacity: 0.75 }}>
        <Link to="/admin" style={{ color: 'var(--gold)', textDecoration: 'none' }}>
          Owner Portal
        </Link>
        <Link to="/kitchen" style={{ color: 'var(--gold)', textDecoration: 'none' }}>
          Kitchen Display
        </Link>
      </div>
    </footer>
  )
}
