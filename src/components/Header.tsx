import { ShoppingBag, Search, MapPin, X, ArrowDown } from 'lucide-react'
import { restaurantConfig } from '../config/restaurant'
import { HERO_FOOD_IMAGE } from '../data/foodImages'

type Props = {
  tableNumber: string | null
  cartCount: number
  onCartClick: () => void
  search: string
  onSearchChange: (value: string) => void
}

export default function Header({
  tableNumber,
  cartCount,
  onCartClick,
  search,
  onSearchChange,
}: Props) {
  const scrollToMenu = () => {
    const el = document.getElementById('explore-menu')
    if (el) el.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <header className="topbar">
        <a
          className="brand"
          href={tableNumber ? `?table=${encodeURIComponent(tableNumber)}` : '/'}
          aria-label={`${restaurantConfig.name} home`}
        >
          <span className="brand-mark" aria-hidden="true">D</span>
          <span>
            <strong>{restaurantConfig.shortName}</strong>
            <small>{restaurantConfig.tagline}</small>
          </span>
        </a>

        <nav className="topbar-links" aria-label="Page sections">
          <a href="#signature-picks">Signature</a>
          <a href="#explore-menu">Menu</a>
          <a href="#visit-us">Visit Us</a>
        </nav>

        <div className="topbar-actions">
          {tableNumber && (
            <span className="topbar-table-badge" aria-label={`Table ${tableNumber}`}>
              Table {tableNumber}
            </span>
          )}
          <button
            type="button"
            className="cart-button"
            onClick={onCartClick}
            aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
          >
            <ShoppingBag size={17} aria-hidden="true" />
            <span>Cart</span>
            <b>{cartCount}</b>
          </button>
        </div>
      </header>

      <section className="hero-band" aria-label="Restaurant welcome">
        <div className="hero-inner">
          <div className="hero-copy hero-animate">
            <span className="eyebrow">
              {restaurantConfig.shortName} {restaurantConfig.tagline} · {restaurantConfig.city}
            </span>
            <h1>
              Discover <em>Our Menu</em>
            </h1>
            <p className="hero-subtitle">A Taste Worth Remembering.</p>
            <p className="hero-desc">
              Freshly brewed South Indian filter coffee, crisp dosas, street-style chaats &amp;
              fine-dine Indian bowls crafted to order.
            </p>
            <div className="hero-actions">
              <button type="button" className="hero-cta" onClick={scrollToMenu}>
                Explore Menu <ArrowDown size={15} aria-hidden="true" />
              </button>
              <div className={`table-pill ${tableNumber ? 'is-table' : ''}`}>
                <MapPin size={14} aria-hidden="true" />
                <span>{tableNumber ? `Dining at Table ${tableNumber}` : 'Dine-in & takeaway'}</span>
              </div>
            </div>
          </div>

          <div className="hero-photo-frame hero-animate-delay">
            <img
              src={HERO_FOOD_IMAGE}
              alt="Golden Masala Dosa and South Indian Filter Coffee at Dhruti's Cafe & Fine Dine"
              className="hero-photo"
            />
          </div>
        </div>
      </section>

      <div className="search-band">
        <div className="search-wrap" role="search">
          <Search size={18} aria-hidden="true" className="search-icon" />
          <input
            type="search"
            value={search}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search masala dosa, filter coffee, biryani, chaats..."
            aria-label="Search menu dishes"
          />
          {search.length > 0 && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </>
  )
}
