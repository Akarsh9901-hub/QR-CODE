import { useRef } from 'react'
import { format } from 'date-fns'
import { Download, FileDown, Printer, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { restaurantConfig } from '../../config/restaurant'
import { downloadInvoicePng } from '../../lib/invoiceImage'
import { downloadInvoicePdf } from '../../lib/invoicePdf'
import { formatPaise } from '../../lib/money'
import { buildUpiPaymentUri } from '../../services/settingsService'
import { useSettingsStore } from '../../store/settingsStore'
import type { Order } from '../../types/ordering'

type Props = {
  order: Order | null
  onClose: () => void
}

export default function PrintableBillModal({ order, onClose }: Props) {
  const settings = useSettingsStore(state => state.settings)
  const qrWrapRef = useRef<HTMLDivElement | null>(null)
  if (!order) return null

  const isPaid = order.paymentStatus === 'verified' || order.status === 'completed'

  const upiUri = buildUpiPaymentUri({
    upiId: settings.upiId,
    payeeName: settings.upiPayeeName,
    amountPaise: order.bill.totalPaise,
    note: `Order ${order.orderReference}${order.tableNumber ? ` Table ${order.tableNumber}` : ''}`,
  })

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="bill-modal"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Printable bill for ${order.orderReference}`}
      >
        <div className="bill-modal-actions no-print" style={{ gap: '8px' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const svg = qrWrapRef.current?.querySelector('svg')
              void downloadInvoicePdf(order, settings, svg)
            }}
          >
            <FileDown size={15} /> Download PDF
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const svg = qrWrapRef.current?.querySelector('svg')
              void downloadInvoicePng(order, settings, svg)
            }}
          >
            <Download size={15} /> PNG
          </button>
          <button type="button" className="btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print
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
              <strong>{isPaid ? 'Amount Paid' : 'Total Payable'}</strong>
              <strong>{formatPaise(order.bill.totalPaise)}</strong>
            </div>
          </div>

          {isPaid ? (
            <div
              style={{
                margin: '14px 0 8px',
                paddingTop: '12px',
                borderTop: '1px dashed #c8bfa8',
                textAlign: 'center',
                color: '#1f6e43',
                fontSize: '12.5px',
                fontWeight: 700,
              }}
            >
              PAID INVOICE ✓ ({(order.paymentMethod || 'UPI').toUpperCase()})
            </div>
          ) : (
            <div
              ref={qrWrapRef}
              style={{
                margin: '14px 0 8px',
                paddingTop: '12px',
                borderTop: '1px dashed #c8bfa8',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <QRCodeSVG value={upiUri} size={110} level="M" />
              <small style={{ fontSize: '11px', color: '#444' }}>
                Scan &amp; Pay {formatPaise(order.bill.totalPaise)} · UPI: {settings.upiId}
              </small>
            </div>
          )}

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
