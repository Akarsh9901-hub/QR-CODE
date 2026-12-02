import { useEffect, useState } from 'react'
import { X, Minus, Plus, Trash2, MessageSquare, MapPin, Info } from 'lucide-react'
import { restaurantConfig } from '../config/restaurant'
import FoodVisual from './FoodVisual'
import type { CartLine } from '../types'

type Props = {
  open: boolean
  lines: CartLine[]
  tableNumber: string | null
  subtotal: number
  onClose: () => void
  onIncrement: (id: string) => void
  onDecrement: (id: string) => void
  onRemove: (id: string) => void
  onUpdateInstructions: (id: string, instructions: string) => void
  onClearCart: () => void
}

export default function CartDrawer({
  open,
  lines,
  tableNumber,
  subtotal,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateInstructions,
  onClearCart,
}: Props) {
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false)

  useEffect(() => {
    if (!open) {
      setPreviewNoticeOpen(false)
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const totalItems = lines.reduce((sum, line) => sum + line.quantity, 0)
  const currency = restaurantConfig.currencySymbol

  return (
    <div
      className="drawer-backdrop"
      onMouseDown={onClose}
      role="presentation"
    >
      <aside
        className="cart-drawer"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Your order cart"
      >
        <div className="drawer-heading">
          <div>
            <span className="eyebrow">YOUR SELECTION</span>
            <h2>Your order</h2>
          </div>
          <div className="drawer-heading-actions">
            {lines.length > 0 && (
              <button
                type="button"
                className="clear-cart-button"
                onClick={onClearCart}
                aria-label="Clear all items from cart"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label="Close cart"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="cart-table">
          <MapPin size={13} aria-hidden="true" />
          <span>
            {tableNumber ? `Dining at Table ${tableNumber}` : 'Dine-in & takeaway'}
          </span>
          {totalItems > 0 && (
            <small className="cart-item-count">
              · {totalItems} {totalItems === 1 ? 'item' : 'items'}
            </small>
          )}
        </div>

        {lines.length === 0 ? (
          <div className="empty-cart">
            <span aria-hidden="true">🛍️</span>
            <h3>Your cart is empty</h3>
            <p>Browse our freshly prepared dishes and add your favourites to begin.</p>
            <button type="button" className="browse-menu-button" onClick={onClose}>
              Explore menu
            </button>
          </div>
        ) : (
          <>
            <div className="cart-lines">
              {lines.map(line => (
                <div className="cart-line" key={line.item.id}>
                  <div className="cart-line-top">
                    <div className="cart-line-thumb">
                      <FoodVisual item={line.item} size="thumb" />
                    </div>

                    <div className="cart-line-info">
                      <div className="cart-line-header">
                        <strong>{line.item.name}</strong>
                        <button
                          type="button"
                          className="remove-line-button"
                          onClick={() => onRemove(line.item.id)}
                          aria-label={`Remove ${line.item.name} from cart`}
                          title="Remove item"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                      <small>
                        {currency}
                        {line.item.price} each
                      </small>

                      <div className="cart-line-controls">
                        <div className="mini-quantity">
                          <button
                            type="button"
                            onClick={() => onDecrement(line.item.id)}
                            aria-label={`Decrease quantity of ${line.item.name}`}
                          >
                            <Minus size={12} aria-hidden="true" />
                          </button>
                          <b>{line.quantity}</b>
                          <button
                            type="button"
                            onClick={() => onIncrement(line.item.id)}
                            aria-label={`Increase quantity of ${line.item.name}`}
                          >
                            <Plus size={12} aria-hidden="true" />
                          </button>
                        </div>

                        <strong className="cart-line-total">
                          {currency}
                          {line.item.price * line.quantity}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <label className="instruction-field">
                    <MessageSquare size={12} aria-hidden="true" />
                    <input
                      type="text"
                      value={line.instructions || ''}
                      onChange={e => onUpdateInstructions(line.item.id, e.target.value)}
                      placeholder="Add cooking instructions (e.g. less spicy, extra ghee)"
                      maxLength={120}
                      aria-label={`Special instructions for ${line.item.name}`}
                    />
                  </label>
                </div>
              ))}
            </div>

            <div className="bill-summary">
              <div>
                <span>Item subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})</span>
                <strong>
                  {currency}
                  {subtotal}
                </strong>
              </div>
              <div>
                <span>Taxes &amp; GST</span>
                <span>Calculated at billing</span>
              </div>
              <div className="bill-total">
                <b>Estimated total</b>
                <b>
                  {currency}
                  {subtotal}
                </b>
              </div>
            </div>

            {previewNoticeOpen && (
              <div className="preview-alert" role="status">
                <Info size={16} aria-hidden="true" />
                <div>
                  <strong>Order preview ready</strong>
                  <p>
                    Online order submission and kitchen routing will be enabled once the
                    restaurant backend is connected. Please share your selection with your server
                    {tableNumber ? ` at Table ${tableNumber}` : ''}.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              className="checkout-button"
              onClick={() => setPreviewNoticeOpen(true)}
            >
              <span>Review order summary</span>
              <span>
                {currency}
                {subtotal} →
              </span>
            </button>
            <p className="checkout-note">
              Menu preview only — orders are not submitted online yet.
            </p>
          </>
        )}
      </aside>
    </div>
  )
}
