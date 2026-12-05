import { useEffect, useState } from 'react'
import { AlertCircle, Maximize2, MessageSquare, Minus, Plus, X } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { getFoodImageUrl } from '../../data/foodImages'
import { getItemDescription } from '../../data/menuDescriptions'
import type { MenuItem } from '../../types'
import FoodVisual from '../FoodVisual'

type Props = {
  item: MenuItem | null
  currentQuantity: number
  tableNumber?: string | null
  onClose: () => void
  onAddWithDetails: (item: MenuItem, quantity: number, instructions?: string) => void
}

export default function DishDetailModal({
  item,
  currentQuantity,
  tableNumber,
  onClose,
  onAddWithDetails,
}: Props) {
  const [qty, setQty] = useState(1)
  const [instructions, setInstructions] = useState('')
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    if (!item) return
    setQty(1)
    setInstructions('')
    setLightboxOpen(false)

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false)
        } else {
          onClose()
        }
      }
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [item, lightboxOpen, onClose])

  if (!item) return null

  const description = getItemDescription(item)
  const imageUrl = getFoodImageUrl(item)
  const isUnavailable = item.isAvailable === false || item.available === false

  const handleConfirmAdd = () => {
    if (isUnavailable) return
    onAddWithDetails(item, qty, instructions)
    onClose()
  }

  return (
    <>
      <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
        <article
          className="dish-detail-modal"
          onMouseDown={e => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
        >
          <div className="dish-detail-media">
            <FoodVisual item={item} size="detail" />
            <button
              type="button"
              className="dish-detail-close"
              onClick={onClose}
              aria-label="Close dish details"
            >
              <X size={18} />
            </button>
            <button
              type="button"
              className="dish-lightbox-trigger"
              onClick={() => setLightboxOpen(true)}
              aria-label={`View full image of ${item.name}`}
            >
              <Maximize2 size={15} /> Zoom
            </button>
            {item.featured && <span className="dish-detail-badge">Signature Pick</span>}
            {isUnavailable && (
              <span className="dish-detail-unavailable-badge">UNAVAILABLE RIGHT NOW</span>
            )}
          </div>

          <div className="dish-detail-body">
            <div className="dish-detail-title-row">
              <span
                className={item.isVeg ? 'veg-mark' : 'nonveg-mark'}
                title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
              >
                <span />
              </span>
              <h2>{item.name}</h2>
              <strong className="dish-detail-price">
                {restaurantConfig.currencySymbol}
                {item.price}
              </strong>
            </div>

            <p className="dish-detail-desc">{description}</p>

            {tableNumber && (
              <p className="dish-detail-table" style={{ fontSize: '12px', color: 'var(--gold)', margin: '0 0 10px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Dining at Table {tableNumber}
              </p>
            )}

            {item.needsPriceReview && (
              <div className="dish-price-review-note">
                <AlertCircle size={14} aria-hidden="true" />
                <span>Transcribed price flagged for menu verification at the restaurant.</span>
              </div>
            )}

            {currentQuantity > 0 && (
              <p className="dish-in-cart-note">
                Currently in cart: <strong>{currentQuantity}</strong>
              </p>
            )}

            <label className="instruction-field dish-detail-instruction">
              <MessageSquare size={14} aria-hidden="true" />
              <input
                type="text"
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                placeholder="Special cooking instructions (e.g. less spicy, no onion)"
                maxLength={120}
              />
            </label>

            <div className="dish-detail-actions">
              <div className="dish-qty-stepper" role="group" aria-label="Select quantity">
                <button
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => setQty(q => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  disabled={isUnavailable}
                  onClick={() => setQty(q => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} />
                </button>
              </div>

              <button
                type="button"
                className="dish-add-cta"
                disabled={isUnavailable}
                onClick={handleConfirmAdd}
              >
                {isUnavailable
                  ? 'Currently Unavailable'
                  : `Add to Order · ${restaurantConfig.currencySymbol}${item.price * qty}`}
              </button>
            </div>
          </div>
        </article>
      </div>

      {lightboxOpen && (
        <div
          className="lightbox-backdrop"
          onMouseDown={() => setLightboxOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Full size photograph of ${item.name}`}
        >
          <button
            type="button"
            className="lightbox-close"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image lightbox"
          >
            <X size={22} />
          </button>
          <div className="lightbox-content" onMouseDown={e => e.stopPropagation()}>
            <img src={imageUrl} alt={item.name} />
            <div className="lightbox-caption">
              <strong>{item.name}</strong>
              <span>
                {restaurantConfig.currencySymbol}
                {item.price}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
