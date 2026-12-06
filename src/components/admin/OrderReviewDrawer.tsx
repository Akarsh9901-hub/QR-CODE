import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { QRCodeSVG } from 'qrcode.react'
import { Check, CheckCircle2, FileDown, MessageCircle, Minus, Plus, Printer, Trash2, X, XCircle } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { downloadInvoicePdf } from '../../lib/invoicePdf'
import { formatPaise, inrToPaise } from '../../lib/money'
import { billingService } from '../../services/billingService'
import { buildUpiPaymentUri } from '../../services/settingsService'
import { useSettingsStore } from '../../store/settingsStore'
import type { Order, OrderLineItem } from '../../types/ordering'
import StatusBadge from '../shared/StatusBadge'

type Props = {
  order: Order | null
  onClose: () => void
  onSaveEdits: (
    orderId: string,
    items: Array<{ menuItemId: string; quantity: number; instructions?: string }>,
    discountPaise: number
  ) => void
  onApprove: (orderId: string) => void
  onReject: (orderId: string, reason: string) => void
  onMarkServed: (orderId: string) => void
  onMarkCompleted: (orderId: string) => void
  onSendWhatsAppBill?: (orderId: string) => void
  onVerifyPayment?: (orderId: string) => void
  onOpenBill: (order: Order) => void
}

export default function OrderReviewDrawer({
  order,
  onClose,
  onSaveEdits,
  onApprove,
  onReject,
  onMarkServed,
  onMarkCompleted,
  onSendWhatsAppBill,
  onVerifyPayment,
  onOpenBill,
}: Props) {
  const [draftItems, setDraftItems] = useState<OrderLineItem[]>([])
  const [discountInr, setDiscountInr] = useState('0')
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectBox, setShowRejectBox] = useState(false)
  const [sendingPdf, setSendingPdf] = useState(false)
  const settings = useSettingsStore(state => state.settings)
  const hiddenQrRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!order) return
    setDraftItems(order.items)
    setDiscountInr(String(Math.round(order.bill.discountPaise / 100)))
    setRejectReason('')
    setShowRejectBox(false)
  }, [order])

  const discountPaise = useMemo(() => {
    const num = Number(discountInr)
    return Number.isFinite(num) && num > 0 ? inrToPaise(num) : 0
  }, [discountInr])

  const liveBill = useMemo(
    () => billingService.calculateBill(draftItems, discountPaise, order?.bill.gstRateBps || 0),
    [draftItems, discountPaise, order?.bill.gstRateBps]
  )

  if (!order) return null

  const isPending = order.status === 'pending_approval'

  const updateQty = (menuItemId: string, delta: number) => {
    setDraftItems(current =>
      current.map(item => {
        if (item.menuItemId !== menuItemId) return item
        const nextQty = Math.max(1, item.quantity + delta)
        return {
          ...item,
          quantity: nextQty,
          lineTotalPaise: item.unitPricePaise * nextQty,
        }
      })
    )
  }

  const removeLine = (menuItemId: string) => {
    if (draftItems.length <= 1) return
    setDraftItems(current => current.filter(item => item.menuItemId !== menuItemId))
  }

  const handleSaveAndApprove = () => {
    onSaveEdits(
      order.id,
      draftItems.map(item => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        instructions: item.instructions,
      })),
      discountPaise
    )
    onApprove(order.id)
  }

  const handleSaveOnly = () => {
    onSaveEdits(
      order.id,
      draftItems.map(item => ({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        instructions: item.instructions,
      })),
      discountPaise
    )
  }

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) return
    onReject(order.id, rejectReason.trim())
  }

  return (
    <div className="drawer-backdrop" onMouseDown={onClose} role="presentation">
      <aside
        className="cart-drawer admin-order-drawer"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${order.orderReference}`}
      >
        <div className="drawer-heading">
          <div>
            <span className="eyebrow">ORDER DETAILS</span>
            <h2>{order.orderReference}</h2>
          </div>
          <div className="drawer-heading-actions">
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onOpenBill(order)}
            >
              <Printer size={14} /> Bill
            </button>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Close drawer">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="admin-order-meta">
          <StatusBadge status={order.status} />
          <span>{order.tableNumber ? `Table ${order.tableNumber}` : 'Dine-in / Takeaway'}</span>
          <span>{format(new Date(order.createdAt), 'dd MMM, h:mm a')}</span>
          <span
            style={{
              fontWeight: 700,
              color:
                order.paymentStatus === 'verified'
                  ? '#1f6e43'
                  : order.paymentStatus === 'pending_verification'
                    ? '#966f2b'
                    : '#625849',
            }}
          >
            {order.paymentStatus === 'verified'
              ? 'Payment Verified ✓'
              : order.paymentStatus === 'pending_verification'
                ? 'Payment Pending Verification'
                : 'Unpaid'}
          </span>
        </div>

        {(order.customerName || order.customerPhone) && (
          <p className="admin-meta-note">
            Guest: {order.customerName || 'Guest'}
            {order.customerPhone ? ` · WhatsApp: ${order.customerPhone}` : ''}
          </p>
        )}
        {order.orderNotes && <p className="admin-meta-note">Order note: {order.orderNotes}</p>}

        <div className="admin-drawer-scroll">
          <h3 className="drawer-section-title">Items</h3>
          <div className="admin-order-items">
            {draftItems.map(item => (
              <div className="admin-order-item" key={item.id}>
                <div className="admin-item-info">
                  <strong>{item.name}</strong>
                  <small>{formatPaise(item.unitPricePaise)} each</small>
                  {item.instructions && (
                    <span className="admin-item-instruction">Note: {item.instructions}</span>
                  )}
                </div>

                <div className="admin-item-actions">
                  {isPending ? (
                    <div className="mini-quantity">
                      <button
                        type="button"
                        onClick={() => updateQty(item.menuItemId, -1)}
                        aria-label={`Decrease ${item.name}`}
                      >
                        <Minus size={12} />
                      </button>
                      <b>{item.quantity}</b>
                      <button
                        type="button"
                        onClick={() => updateQty(item.menuItemId, 1)}
                        aria-label={`Increase ${item.name}`}
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  ) : (
                    <span className="admin-qty-static">× {item.quantity}</span>
                  )}

                  <strong className="admin-line-price">{formatPaise(item.lineTotalPaise)}</strong>

                  {isPending && draftItems.length > 1 && (
                    <button
                      type="button"
                      className="remove-line-button"
                      onClick={() => removeLine(item.menuItemId)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {isPending && (
            <div className="admin-discount-box">
              <label htmlFor="discount-input">Discount (₹)</label>
              <input
                id="discount-input"
                type="number"
                min={0}
                step={1}
                value={discountInr}
                onChange={e => setDiscountInr(e.target.value)}
              />
            </div>
          )}

          <div className="bill-summary">
            <div>
              <span>Subtotal</span>
              <strong>{formatPaise(liveBill.subtotalPaise)}</strong>
            </div>
            {liveBill.discountPaise > 0 && (
              <div>
                <span>Discount</span>
                <strong>−{formatPaise(liveBill.discountPaise)}</strong>
              </div>
            )}
            <div className="bill-total">
              <b>Calculated Total</b>
              <b>{formatPaise(liveBill.totalPaise)}</b>
            </div>
          </div>

          <h3 className="drawer-section-title">Status History</h3>
          <ul className="status-history-list">
            {order.statusHistory.map(entry => (
              <li key={entry.id}>
                <div>
                  <strong>{entry.toStatus.replace('_', ' ')}</strong>
                  <span> · {entry.changedBy}</span>
                </div>
                <small>{format(new Date(entry.changedAt), 'h:mm:ss a')}</small>
                {entry.note && <p>{entry.note}</p>}
              </li>
            ))}
          </ul>
        </div>

        {isPending && (
          <div className="admin-drawer-footer">
            {showRejectBox ? (
              <div className="reject-box">
                <input
                  type="text"
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Reason for rejecting order (required)"
                  aria-label="Rejection reason"
                />
                <div className="reject-box-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setShowRejectBox(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-danger btn-sm"
                    disabled={!rejectReason.trim()}
                    onClick={handleConfirmReject}
                  >
                    Confirm Reject
                  </button>
                </div>
              </div>
            ) : (
              <div className="admin-approval-actions">
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={() => setShowRejectBox(true)}
                >
                  <XCircle size={15} /> Reject
                </button>
                <button type="button" className="btn-secondary" onClick={handleSaveOnly}>
                  Save Edits
                </button>
                <button type="button" className="btn-primary" onClick={handleSaveAndApprove}>
                  <Check size={15} /> Approve &amp; Send to Kitchen
                </button>
              </div>
            )}
          </div>
        )}

        {order.status === 'ready' && (
          <div className="admin-drawer-footer">
            <button type="button" className="btn-primary" onClick={() => onMarkServed(order.id)}>
              Mark Served
            </button>
          </div>
        )}

        {(order.status === 'served' || order.status === 'completed') && (
          <div className="admin-drawer-footer" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <div ref={hiddenQrRef} style={{ position: 'absolute', left: '-9999px', width: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
              <QRCodeSVG
                value={buildUpiPaymentUri({
                  upiId: settings.upiId,
                  payeeName: settings.upiPayeeName,
                  amountPaise: order.bill.totalPaise,
                  note: `Order ${order.orderReference}${order.tableNumber ? ` Table ${order.tableNumber}` : ''}`,
                })}
                size={160}
                level="M"
              />
            </div>

            <button
              type="button"
              className="btn-secondary"
              disabled={sendingPdf}
              onClick={async () => {
                setSendingPdf(true)
                try {
                  const svg = hiddenQrRef.current?.querySelector('svg')
                  await downloadInvoicePdf(order, settings, svg)
                  toast.success(`Downloaded Invoice-${order.orderReference}.pdf`)
                } finally {
                  setSendingPdf(false)
                }
              }}
            >
              <FileDown size={15} /> Download PDF
            </button>

            {order.customerPhone && onSendWhatsAppBill && (
              <a
                href={`https://wa.me/91${order.customerPhone}?text=${encodeURIComponent(
                  order.paymentStatus === 'verified' || order.status === 'completed'
                    ? `*${restaurantConfig.name} — Paid Tax Invoice*\n` +
                        `Order: *${order.orderReference}* · Table: *${order.tableNumber || '-'}*\n` +
                        `Guest: ${order.customerName || 'Guest'}\n` +
                        `Status: *PAID ✓* (${(order.paymentMethod || 'UPI').toUpperCase()})\n` +
                        `------------------------------\n` +
                        order.items
                          .map(i => `${i.quantity} × ${i.name} — ${formatPaise(i.lineTotalPaise)}`)
                          .join('\n') +
                        `\n------------------------------\n` +
                        `*Amount Paid: ${formatPaise(order.bill.totalPaise)}*\n\n` +
                        `View / Download Paid Invoice PDF:\n${window.location.origin}/bill/${order.id}\n\n` +
                        `Thank you for dining with us!`
                    : `*${restaurantConfig.name} — Tax Invoice*\n` +
                        `Order: *${order.orderReference}* · Table: *${order.tableNumber || '-'}*\n` +
                        `Guest: ${order.customerName || 'Guest'}\n` +
                        `------------------------------\n` +
                        order.items
                          .map(i => `${i.quantity} × ${i.name} — ${formatPaise(i.lineTotalPaise)}`)
                          .join('\n') +
                        `\n------------------------------\n` +
                        `*Total Payable: ${formatPaise(order.bill.totalPaise)}*\n` +
                        `UPI ID: ${settings.upiId}\n\n` +
                        `View Invoice & Scan QR to Pay:\n${window.location.origin}/bill/${order.id}\n\n` +
                        `Thank you for dining with us!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary"
                onClick={() => onSendWhatsAppBill(order.id)}
              >
                <MessageCircle size={15} />{' '}
                {order.paymentStatus === 'verified' || order.status === 'completed'
                  ? 'Send Paid Invoice on WhatsApp'
                  : 'Send Bill on WhatsApp'}
              </a>
            )}
            {order.paymentStatus !== 'verified' && onVerifyPayment && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onVerifyPayment(order.id)}
              >
                <CheckCircle2 size={15} /> Verify Payment
              </button>
            )}
            {order.status === 'served' && !onVerifyPayment && (
              <button type="button" className="btn-primary" onClick={() => onMarkCompleted(order.id)}>
                Mark Completed
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}
