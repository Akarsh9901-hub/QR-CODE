import { useState } from 'react'
import { format } from 'date-fns'
import { CheckCircle2, ChevronDown, ChevronUp, Clock, X } from 'lucide-react'
import { formatPaise } from '../../lib/money'
import type { Order } from '../../types/ordering'
import StatusBadge from '../shared/StatusBadge'

type Props = {
  order: Order
  onDismiss: () => void
  onOpenFocusScreen?: () => void
}

const STATUS_MESSAGES: Record<Order['status'], string> = {
  pending_approval: 'Your order is with the restaurant desk for confirmation.',
  approved: 'Order approved! Sent to the kitchen queue.',
  preparing: 'Our kitchen is freshly preparing your dishes.',
  ready: 'Your order is ready and will be served shortly.',
  served: 'Enjoy your meal! Served at your table.',
  completed: 'Order completed. Thank you for dining with us!',
  rejected: 'This order could not be accepted.',
  cancelled: 'This order was cancelled.',
}

export default function OrderTrackerBanner({ order, onDismiss, onOpenFocusScreen }: Props) {
  const [expanded, setExpanded] = useState(true)

  return (
    <section className="order-tracker" aria-label="Current order status">
      <div className="order-tracker-header">
        <div className="order-tracker-title">
          <CheckCircle2 size={18} className="tracker-icon" aria-hidden="true" />
          <div>
            <div className="tracker-ref-row">
              <strong>Order {order.orderReference}</strong>
              <StatusBadge status={order.status} />
            </div>
            <p className="tracker-sub">
              {order.tableNumber ? `Table ${order.tableNumber}` : 'Dine-in / Takeaway'} ·{' '}
              {formatPaise(order.bill.totalPaise)} · Placed{' '}
              {format(new Date(order.createdAt), 'h:mm a')}
            </p>
          </div>
        </div>

        <div className="tracker-actions">
          {onOpenFocusScreen && (
            <button
              type="button"
              className="tracker-toggle"
              onClick={onOpenFocusScreen}
              aria-label="View full order status screen"
              title="Full status screen"
              style={{ width: 'auto', padding: '0 10px', fontSize: '12px', fontWeight: 600 }}
            >
              Status
            </button>
          )}
          <button
            type="button"
            className="tracker-toggle"
            onClick={() => setExpanded(prev => !prev)}
            aria-expanded={expanded}
            aria-label={expanded ? 'Collapse order details' : 'Expand order details'}
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button
            type="button"
            className="tracker-dismiss"
            onClick={onDismiss}
            aria-label="Hide order tracker"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="order-tracker-body">
          <p className="tracker-status-msg">
            <Clock size={14} aria-hidden="true" />
            <span>
              {STATUS_MESSAGES[order.status]}
              {order.status === 'rejected' && order.rejectionReason
                ? ` Reason: ${order.rejectionReason}`
                : ''}
            </span>
          </p>

          <ul className="tracker-items">
            {order.items.map(item => (
              <li key={item.id}>
                <span>
                  {item.quantity} × {item.name}
                  {item.instructions && (
                    <small className="tracker-note">Note: {item.instructions}</small>
                  )}
                </span>
                <strong>{formatPaise(item.lineTotalPaise)}</strong>
              </li>
            ))}
          </ul>

          <div className="tracker-footer-note">
            <span>Demo tracking (saved locally in browser)</span>
            <strong>Total: {formatPaise(order.bill.totalPaise)}</strong>
          </div>
        </div>
      )}
    </section>
  )
}
