import { useState } from 'react'
import { format } from 'date-fns'
import { QRCodeSVG } from 'qrcode.react'
import {
  Banknote,
  CheckCircle2,
  ChefHat,
  Clock,
  ExternalLink,
  MapPin,
  QrCode,
  Star,
  UtensilsCrossed,
} from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { formatPaise } from '../../lib/money'
import { buildUpiPaymentUri } from '../../services/settingsService'
import { useSettingsStore } from '../../store/settingsStore'
import type { Order, OrderStatus, PaymentMethod } from '../../types/ordering'
import StatusBadge from '../shared/StatusBadge'

type Props = {
  order: Order
  onBrowseMenu: () => void
  onSubmitPayment?: (orderId: string, method: PaymentMethod) => void
}

const PROGRESS_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending_approval', label: 'Order Received' },
  { key: 'approved', label: 'Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'served', label: 'Served' },
]

const STATUS_HEADINGS: Record<OrderStatus, { title: string; subtitle: string }> = {
  pending_approval: {
    title: 'Your order is with our desk',
    subtitle: 'We are confirming your order and sending it to the kitchen.',
  },
  approved: {
    title: 'Order confirmed!',
    subtitle: 'Your order has been sent to our kitchen team.',
  },
  preparing: {
    title: 'Your food is being prepared',
    subtitle: 'Our chefs are freshly preparing your dishes.',
  },
  ready: {
    title: 'Your order is ready!',
    subtitle: 'Our server is bringing your dishes to your table.',
  },
  served: {
    title: 'Served at your table',
    subtitle: 'Enjoy your meal! You can order more items anytime.',
  },
  completed: {
    title: 'Thank you for dining with us!',
    subtitle: 'Your order is complete.',
  },
  rejected: {
    title: 'Order could not be accepted',
    subtitle: 'Please speak with our staff or place a new order from the menu.',
  },
  cancelled: {
    title: 'Order cancelled',
    subtitle: 'You can browse the menu anytime to place a new order.',
  },
}

function getActiveStepIndex(status: OrderStatus): number {
  const idx = PROGRESS_STEPS.findIndex(s => s.key === status)
  if (idx >= 0) return idx
  if (status === 'completed') return PROGRESS_STEPS.length - 1
  return -1
}

export default function OrderPreparingScreen({
  order,
  onBrowseMenu,
  onSubmitPayment,
}: Props) {
  const [selectedStars, setSelectedStars] = useState(5)
  const settings = useSettingsStore(state => state.settings)
  const heading = STATUS_HEADINGS[order.status]
  const activeStep = getActiveStepIndex(order.status)
  const isTerminated = order.status === 'rejected' || order.status === 'cancelled'
  const isPaymentVerified = order.paymentStatus === 'verified' || order.status === 'completed'
  const showBillAndPayment = order.status === 'served' && !isPaymentVerified

  const upiUri = buildUpiPaymentUri({
    upiId: settings.upiId,
    payeeName: settings.upiPayeeName,
    amountPaise: order.bill.totalPaise,
    note: `Order ${order.orderReference}${order.tableNumber ? ` Table ${order.tableNumber}` : ''}`,
  })

  return (
    <section className="preparing-wrap" aria-label="Order preparation status">
      <div className="preparing-card">
        <div className="preparing-head">
          <div className="preparing-icon-ring" aria-hidden="true">
            {order.status === 'served' || order.status === 'completed' ? (
              <CheckCircle2 size={28} />
            ) : (
              <ChefHat size={28} />
            )}
          </div>

          {order.tableNumber && (
            <div className="checkin-table-pill">
              <MapPin size={14} aria-hidden="true" />
              <span>Dining at Table {order.tableNumber}</span>
            </div>
          )}

          <h1>{heading.title}</h1>
          <p className="preparing-subtitle">
            {heading.subtitle}
            {order.status === 'rejected' && order.rejectionReason
              ? ` Reason: ${order.rejectionReason}`
              : ''}
          </p>

          <div className="preparing-meta-row">
            <strong>Order {order.orderReference}</strong>
            <StatusBadge status={order.status} />
            <span className="preparing-time">
              <Clock size={12} aria-hidden="true" /> {format(new Date(order.createdAt), 'h:mm a')}
            </span>
          </div>
        </div>

        {!isTerminated && (
          <ol className="preparing-steps" aria-label="Order progress">
            {PROGRESS_STEPS.map((step, index) => {
              const isDone = index < activeStep
              const isCurrent = index === activeStep
              return (
                <li
                  key={step.key}
                  className={`preparing-step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
                >
                  <span className="preparing-step-dot" aria-hidden="true">
                    {isDone ? '✓' : index + 1}
                  </span>
                  <span className="preparing-step-label">{step.label}</span>
                </li>
              )
            })}
          </ol>
        )}

        <div className="preparing-summary">
          <div className="preparing-summary-head">
            <span>Order Summary</span>
            <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span>
          </div>
          <ul className="preparing-items">
            {order.items.map(item => (
              <li key={item.id}>
                <span>
                  {item.quantity} × {item.name}
                  {item.instructions && (
                    <small className="preparing-item-note">Note: {item.instructions}</small>
                  )}
                </span>
                <strong>{formatPaise(item.lineTotalPaise)}</strong>
              </li>
            ))}
          </ul>
          <div className="preparing-total-row">
            <span>Estimated Total</span>
            <strong>{formatPaise(order.bill.totalPaise)}</strong>
          </div>
        </div>

        {showBillAndPayment && (
          <div className="preparing-payment-box">
            <div className="preparing-payment-head">
              <strong>
                <QrCode size={15} aria-hidden="true" /> Bill &amp; UPI Payment
              </strong>
              <span>{formatPaise(order.bill.totalPaise)}</span>
            </div>

            {order.billSentAt && order.customerPhone && (
              <p className="preparing-bill-note">
                Bill sent to your WhatsApp ({order.customerPhone}).
              </p>
            )}

            {order.paymentStatus === 'pending_verification' ? (
              <div className="preparing-pending-verify" role="status">
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>
                  {order.paymentMethod === 'cash'
                    ? `Please pay ${formatPaise(order.bill.totalPaise)} in cash directly at the counter. Waiting for owner confirmation…`
                    : `Payment submitted (${order.paymentReference || 'UPI'}). Waiting for owner verification…`}
                </span>
              </div>
            ) : (
              <>
                <div className="preparing-qr-row">
                  <div className="preparing-qr-frame">
                    <QRCodeSVG value={upiUri} size={136} level="M" includeMargin={false} />
                  </div>
                  <div className="preparing-qr-info">
                    <p>Scan with GPay, PhonePe, Paytm, or any UPI app to pay.</p>
                    <small>UPI ID: {settings.upiId}</small>
                    <div className="preparing-pay-actions">
                      <a href={upiUri} className="preparing-upi-link">
                        Open UPI App
                      </a>
                      {onSubmitPayment && (
                        <button
                          type="button"
                          className="preparing-paid-btn"
                          onClick={() => onSubmitPayment(order.id, 'upi')}
                        >
                          I Have Paid (UPI)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {onSubmitPayment && (
                  <button
                    type="button"
                    className="preparing-cash-btn"
                    onClick={() => onSubmitPayment(order.id, 'cash')}
                    style={{
                      marginTop: '12px',
                      width: '100%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(198, 161, 91, 0.4)',
                      background: 'rgba(245, 239, 227, 0.06)',
                      color: '#F5EFE3',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Banknote size={15} aria-hidden="true" />
                    <span>Pay Cash Directly at Counter ({formatPaise(order.bill.totalPaise)})</span>
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {isPaymentVerified && (
          <div className="preparing-review-box">
            <div className="preparing-verified-pill">
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>Payment Verified · Thank You!</span>
            </div>
            <h2>How was your experience?</h2>
            <p>
              Tap below to rate <strong>{restaurantConfig.name}</strong> on Google Reviews.
            </p>
            <div className="preparing-stars" role="radiogroup" aria-label="Select star rating">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  type="button"
                  className={`preparing-star-btn ${star <= selectedStars ? 'is-active' : ''}`}
                  onClick={() => setSelectedStars(star)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  <Star
                    size={24}
                    fill={star <= selectedStars ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <a
              href={restaurantConfig.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="preparing-google-btn"
            >
              <span>Rate Us {selectedStars}★ on Google</span>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          </div>
        )}

        <p className="preparing-prep-note">{restaurantConfig.prepTimeNote}</p>

        <button type="button" className="preparing-menu-btn" onClick={onBrowseMenu}>
          <UtensilsCrossed size={16} aria-hidden="true" />
          <span>View Menu / Order More</span>
        </button>
      </div>
    </section>
  )
}
