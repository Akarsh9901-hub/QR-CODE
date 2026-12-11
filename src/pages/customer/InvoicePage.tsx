import { useRef } from 'react'
import { format } from 'date-fns'
import { ExternalLink, FileDown, Printer } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useParams, useSearchParams } from 'react-router-dom'
import { restaurantConfig } from '../../config/restaurant'
import { downloadInvoicePdf } from '../../lib/invoicePdf'
import { formatPaise } from '../../lib/money'
import { buildUpiPaymentUri } from '../../services/settingsService'
import { useOrderStore } from '../../store/orderStore'
import { useSettingsStore } from '../../store/settingsStore'

export default function InvoicePage() {
  const { orderId } = useParams<{ orderId: string }>()
  const [searchParams] = useSearchParams()
  const viewToken = searchParams.get('token')?.trim() || ''
  const orders = useOrderStore(state => state.orders)
  const settings = useSettingsStore(state => state.settings)
  const qrRef = useRef<HTMLDivElement | null>(null)

  const order = orders.find(o => o.id === orderId || o.orderReference === orderId) || null
  const tokenRejected = Boolean(order?.viewToken && order.viewToken !== viewToken)

  if (!order || tokenRejected) {
    return (
      <div className="invoice-public-shell">
        <div className="printable-receipt" style={{ maxWidth: '420px', margin: '0 auto', textAlign: 'center' }}>
          <h2>{restaurantConfig.name}</h2>
          <p style={{ marginTop: '12px', color: '#5c5346' }}>
            {tokenRejected
              ? 'Invalid or missing receipt access token.'
              : 'Invoice not found or still syncing. Please wait a moment and refresh.'}
          </p>
        </div>
      </div>
    )
  }

  const isPaid = order.paymentStatus === 'verified' || order.status === 'completed'

  const upiUri = buildUpiPaymentUri({
    upiId: settings.upiId,
    payeeName: settings.upiPayeeName,
    amountPaise: order.bill.totalPaise,
    includeAmount: Boolean(settings.includeAmountInUpiQr),
    note: `Order ${order.orderReference}${order.tableNumber ? ` Table ${order.tableNumber}` : ''}`,
  })

  return (
    <div className="invoice-public-shell">
      <div className="invoice-public-actions no-print" style={{ gap: '8px' }}>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            const svg = qrRef.current?.querySelector('svg')
            void downloadInvoicePdf(order, settings, svg)
          }}
        >
          <FileDown size={15} /> {isPaid ? 'Download Paid PDF' : 'Download PDF'}
        </button>
        <button type="button" className="btn-secondary" onClick={() => window.print()}>
          <Printer size={15} /> Print
        </button>
      </div>

      <div className="printable-receipt invoice-public-card">
        <header className="receipt-header">
          <h2>{restaurantConfig.name}</h2>
          <p>{restaurantConfig.address}</p>
          <p>Tel: {restaurantConfig.phones.join(' · ')}</p>
          {isPaid && (
            <div
              style={{
                display: 'inline-block',
                marginTop: '8px',
                padding: '4px 14px',
                borderRadius: '999px',
                border: '1.5px solid #1f6e43',
                color: '#1f6e43',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '0.08em',
              }}
            >
              PAID INVOICE ✓
            </div>
          )}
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
            Payment Verified ({(order.paymentMethod || 'UPI').toUpperCase()})
            {order.paidAt ? ` · ${format(new Date(order.paidAt), 'dd MMM yyyy, h:mm a')}` : ''}
          </div>
        ) : (
          <div
            ref={qrRef}
            style={{
              margin: '14px 0 8px',
              paddingTop: '12px',
              borderTop: '1px dashed #c8bfa8',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <QRCodeSVG value={upiUri} size={140} level="M" />
            <small style={{ fontSize: '12px', color: '#444' }}>
              Scan &amp; Pay {formatPaise(order.bill.totalPaise)} · UPI: {settings.upiId}
            </small>
            <a
              href={upiUri}
              className="btn-primary no-print"
              style={{ textDecoration: 'none', marginTop: '4px' }}
            >
              Pay via UPI App <ExternalLink size={14} />
            </a>
          </div>
        )}

        <p className="receipt-footer">
          Thank you for dining with {restaurantConfig.name}!
        </p>
      </div>
    </div>
  )
}
