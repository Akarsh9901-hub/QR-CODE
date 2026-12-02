import { format, formatDistanceToNow } from 'date-fns'
import { ChefHat, CheckCircle2, Clock, UtensilsCrossed } from 'lucide-react'
import type { Order } from '../../types/ordering'
import StatusBadge from '../shared/StatusBadge'

type Props = {
  order: Order
  onStartPreparing: (orderId: string) => void
  onMarkReady: (orderId: string) => void
  onMarkServed: (orderId: string) => void
}

export default function KitchenOrderCard({
  order,
  onStartPreparing,
  onMarkReady,
  onMarkServed,
}: Props) {
  return (
    <article className={`kitchen-card kitchen-card--${order.status}`}>
      <header className="kitchen-card-header">
        <div>
          <span className="kitchen-table">
            {order.tableNumber ? `TABLE ${order.tableNumber}` : 'TAKEAWAY'}
          </span>
          <h3>{order.orderReference}</h3>
        </div>
        <StatusBadge status={order.status} />
      </header>

      <div className="kitchen-time-row">
        <Clock size={15} aria-hidden="true" />
        <span>
          Received {format(new Date(order.createdAt), 'h:mm a')} (
          {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })})
        </span>
      </div>

      {order.orderNotes && (
        <div className="kitchen-order-note">
          <strong>Table Note:</strong> {order.orderNotes}
        </div>
      )}

      <ul className="kitchen-items">
        {order.items.map(item => (
          <li key={item.id}>
            <span className="kitchen-qty">{item.quantity}×</span>
            <div className="kitchen-item-detail">
              <strong>{item.name}</strong>
              {item.instructions && (
                <p className="kitchen-item-instruction">⚠ {item.instructions}</p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <footer className="kitchen-card-actions">
        {order.status === 'approved' && (
          <button
            type="button"
            className="kitchen-btn kitchen-btn--start"
            onClick={() => onStartPreparing(order.id)}
          >
            <ChefHat size={20} /> Start Preparing
          </button>
        )}

        {order.status === 'preparing' && (
          <button
            type="button"
            className="kitchen-btn kitchen-btn--ready"
            onClick={() => onMarkReady(order.id)}
          >
            <CheckCircle2 size={20} /> Mark Ready
          </button>
        )}

        {order.status === 'ready' && (
          <button
            type="button"
            className="kitchen-btn kitchen-btn--served"
            onClick={() => onMarkServed(order.id)}
          >
            <UtensilsCrossed size={20} /> Mark Served
          </button>
        )}
      </footer>
    </article>
  )
}
