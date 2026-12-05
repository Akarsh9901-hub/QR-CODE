import { useEffect, useMemo, useState } from 'react'
import {
  X,
  Minus,
  Plus,
  Trash2,
  MessageSquare,
  MapPin,
  Send,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import { formatPaise } from '../../lib/money'
import FoodVisual from '../FoodVisual'
import type { CartLine, MenuItem } from '../../types'

type Props = {
  open: boolean
  lines: CartLine[]
  latestMenuItems: MenuItem[]
  tableNumber: string | null
  guestName?: string | null
  guestPhone?: string | null
  subtotalPaise: number
  onClose: () => void
  onIncrement: (id: string) => void
  onDecrement: (id: string) => void
  onRemove: (id: string) => void
  onUpdateInstructions: (id: string, instructions: string) => void
  onConfirmPriceUpdates: () => void
  onClearCart: () => void
  onSubmitOrder: (customerName?: string, orderNotes?: string) => void
}

export default function CartDrawer({
  open,
  lines,
  latestMenuItems,
  tableNumber,
  guestName,
  guestPhone,
  subtotalPaise,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateInstructions,
  onConfirmPriceUpdates,
  onClearCart,
  onSubmitOrder,
}: Props) {
  const [customerName, setCustomerName] = useState(guestName || '')
  const [orderNotes, setOrderNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (guestName && !customerName) {
      setCustomerName(guestName)
    }
  }, [guestName, customerName])

  const latestMap = useMemo(
    () => new Map(latestMenuItems.map(item => [item.id, item])),
    [latestMenuItems]
  )

  const unavailableLines = useMemo(
    () =>
      lines.filter(line => {
        const latest = latestMap.get(line.item.id)
        return !latest || latest.isAvailable === false || latest.available === false
      }),
    [lines, latestMap]
  )

  const priceChangedLines = useMemo(
    () =>
      lines.flatMap(line => {
        const latest = latestMap.get(line.item.id)
        if (!latest || latest.price === line.item.price) return []
        return [{ line, newPrice: latest.price }]
      }),
    [lines, latestMap]
  )

  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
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
  const hasUnavailable = unavailableLines.length > 0
  const hasPriceChanges = priceChangedLines.length > 0
  const missingTable = !tableNumber
  const checkoutBlocked = hasUnavailable || hasPriceChanges || missingTable || submitting

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (lines.length === 0 || checkoutBlocked) return
    setSubmitting(true)
    try {
      onSubmitOrder(customerName, orderNotes)
      setCustomerName('')
      setOrderNotes('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="drawer-backdrop" onMouseDown={onClose} role="presentation">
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
            {tableNumber ? `Dining at Table ${tableNumber}` : 'Valid Table QR Required'}
            {guestName ? ` · ${guestName}` : ''}
            {guestPhone ? ` (${guestPhone})` : ''}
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
          <form className="cart-form" onSubmit={handleSubmit}>
            {hasUnavailable && (
              <div className="cart-alert cart-alert--error" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <div>
                  <strong>Unavailable dish in cart</strong>
                  <p>
                    {unavailableLines.map(l => l.item.name).join(', ')} became unavailable. Remove{' '}
                    {unavailableLines.length === 1 ? 'it' : 'them'} to continue ordering.
                  </p>
                </div>
              </div>
            )}

            {hasPriceChanges && (
              <div className="cart-alert cart-alert--warn" role="status">
                <RefreshCw size={16} aria-hidden="true" />
                <div className="cart-alert-body">
                  <strong>Menu prices updated</strong>
                  <p>
                    {priceChangedLines
                      .map(p => `${p.line.item.name}: ₹${p.line.item.price} → ₹${p.newPrice}`)
                      .join(' · ')}
                  </p>
                  <button
                    type="button"
                    className="confirm-price-btn"
                    onClick={onConfirmPriceUpdates}
                  >
                    Confirm Updated Prices
                  </button>
                </div>
              </div>
            )}

            <div className="cart-lines">
              {lines.map(line => {
                const latest = latestMap.get(line.item.id)
                const isLineUnavailable =
                  !latest || latest.isAvailable === false || latest.available === false
                const priceChanged = latest && latest.price !== line.item.price

                return (
                  <div
                    className={`cart-line ${isLineUnavailable ? 'is-unavailable' : ''}`}
                    key={line.item.id}
                  >
                    <div className="cart-line-top">
                      <div className="cart-line-thumb">
                        <FoodVisual item={latest || line.item} size="thumb" />
                      </div>

                      <div className="cart-line-info">
                        <div className="cart-line-header">
                          <strong>{latest?.name || line.item.name}</strong>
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

                        {isLineUnavailable ? (
                          <small className="cart-line-unavail-msg">
                            Unavailable right now — remove to continue
                          </small>
                        ) : (
                          <small>
                            ₹{line.item.price} each
                            {priceChanged && ` (updated to ₹${latest.price})`}
                          </small>
                        )}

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
                              disabled={isLineUnavailable}
                              onClick={() => onIncrement(line.item.id)}
                              aria-label={`Increase quantity of ${line.item.name}`}
                            >
                              <Plus size={12} aria-hidden="true" />
                            </button>
                          </div>

                          <strong className="cart-line-total">
                            ₹{line.item.price * line.quantity}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {!isLineUnavailable && (
                      <label className="instruction-field">
                        <MessageSquare size={12} aria-hidden="true" />
                        <input
                          type="text"
                          value={line.instructions || ''}
                          onChange={e => onUpdateInstructions(line.item.id, e.target.value)}
                          placeholder="Special instructions (e.g. less spicy, extra ghee)"
                          maxLength={120}
                          aria-label={`Special instructions for ${line.item.name}`}
                        />
                      </label>
                    )}
                  </div>
                )
              })}
            </div>

            <div className="order-guest-fields">
              <input
                type="text"
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                placeholder="Your name (optional)"
                maxLength={60}
                aria-label="Guest name"
              />
              <input
                type="text"
                value={orderNotes}
                onChange={e => setOrderNotes(e.target.value)}
                placeholder="Overall table note (optional)"
                maxLength={140}
                aria-label="Overall order note"
              />
            </div>

            <div className="bill-summary">
              <div>
                <span>
                  Item subtotal ({totalItems} {totalItems === 1 ? 'item' : 'items'})
                </span>
                <strong>{formatPaise(subtotalPaise)}</strong>
              </div>
              <div>
                <span>Taxes &amp; discounts</span>
                <span>Confirmed at billing</span>
              </div>
              <div className="bill-total">
                <b>Estimated total</b>
                <b>{formatPaise(subtotalPaise)}</b>
              </div>
            </div>

            <button
              type="submit"
              className="checkout-button"
              disabled={checkoutBlocked}
            >
              <span>
                <Send size={15} aria-hidden="true" />{' '}
                {missingTable
                  ? 'Valid Table QR Required'
                  : hasUnavailable
                    ? 'Remove unavailable items'
                    : hasPriceChanges
                      ? 'Confirm prices above'
                      : 'Place Order'}
              </span>
              <span>{formatPaise(subtotalPaise)} →</span>
            </button>
            <p className="checkout-note">
              Demo mode: Orders are saved locally and sent for owner approval before reaching the
              kitchen. Online payments are not connected.
            </p>
          </form>
        )}
      </aside>
    </div>
  )
}
