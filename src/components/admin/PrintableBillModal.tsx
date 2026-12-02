import { format } from 'date-fns'
import { Printer, X } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { formatPaise } from '../../lib/money'
import type { Order } from '../../types/ordering'

type Props = {
  order: Order | null
  onClose: () => void
}

export default function PrintableBillModal({ order, onClose }: Props) {
  if (!order) return null

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="bill-modal"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Printable bill for ${order.orderReference}`}
      >
        <div className="bill-modal-actions no-print">
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Bill
          </button>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close bill preview">
            <X size={18} />
          </button>
        </div>

        <div className="printable-receipt">
          <header className="receipt-header">
            <h2>{restaurantConfig.name}</h2>
            <p>{restaurantConfig.address}</p>
            <p>Tel: {restaurantConfig.phones.join(' · ')}</p>
          </header>

          <div className="receipt-meta">
            <div>
              <span>Order Ref:</span>
              <strong>{order.orderReference}</strong>
            </div>
            <div>
              <span>Table:</span>
              <strong>{order.tableNumber ? `Table ${order.tableNumber}` : 'Dine-in / Takeaway'}</strong>
            </div>
            <div>
              <span>Date:</span>
              <span>{format(new Date(order.createdAt), 'dd MMM yyyy, h:mm a')}</span>
            </div>
            {order.customerName && (
              <div>
                <span>Guest:</span>
                <span>{order.customerName}</span>
              </div>
            )}
          </div>

          <table className="receipt-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Rate</th>
                <th>Amt</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map(item => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatPaise(item.unitPricePaise)}</td>
                  <td>{formatPaise(item.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="receipt-totals">
            <div>
              <span>Subtotal</span>
              <span>{formatPaise(order.bill.subtotalPaise)}</span>
            </div>
            {order.bill.discountPaise > 0 && (
              <div>
                <span>Discount</span>
                <span>−{formatPaise(order.bill.discountPaise)}</span>
              </div>
            )}
            <div>
              <span>GST / Taxes</span>
              <span>{order.bill.taxPaise > 0 ? formatPaise(order.bill.taxPaise) : '₹0 (Demo)'}</span>
            </div>
            <div className="receipt-grand-total">
              <strong>Total Payable</strong>
              <strong>{formatPaise(order.bill.totalPaise)}</strong>
            </div>
          </div>

          <p className="receipt-footer">
            Thank you for dining with {restaurantConfig.name}!
            <br />
            <small>Preview bill generated in local demo mode.</small>
          </p>
        </div>
      </div>
    </div>
  )
}
