import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Banknote, Check, CheckCircle2, MessageCircle, Minus, Plus, Printer, Receipt, Trash2, X, XCircle } from 'lucide-react'
import { restaurantConfig } from '../../config/restaurant'
import { formatPaise, inrToPaise } from '../../lib/money'
import { billingService } from '../../services/billingService'
import { useSettingsStore } from '../../store/settingsStore'
import type { Order, OrderLineItem, PaymentMethod } from '../../types/ordering'
import StatusBadge from '../shared/StatusBadge'

type Props = {
  order: Order | null
  onClose: () => void
  onSaveEdits: (
    orderId: string,
    items: Array<{
      menuItemId: string
      name?: string
      unitPricePaise?: number
      quantity: number
      instructions?: string
    }>,
    discountPaise: number
  ) => void
  onApprove: (orderId: string) => void
  onReject: (orderId: string, reason: string) => void
  onMarkServed: (orderId: string) => void
  onMarkCompleted: (orderId: string) => void
  onSendWhatsAppBill?: (orderId: string) => void
  onVerifyPayment?: (orderId: string, method: PaymentMethod) => void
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
  const [customItemName, setCustomItemName] = useState('')
  const [customItemPrice, setCustomItemPrice] = useState('')
  const [customItemQty, setCustomItemQty] = useState('1')
  const settings = useSettingsStore(state => state.settings)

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
  const isEditable =
    order.paymentStatus !== 'verified' &&
    !['completed', 'rejected', 'cancelled'].includes(order.status)

  const handleAddCustomItem = () => {
    const trimmed = customItemName.trim()
    const priceNum = Number(customItemPrice)
    const qtyNum = Math.max(1, Math.floor(Number(customItemQty) || 1))
    if (!trimmed || !Number.isFinite(priceNum) || priceNum < 0) return
    const unitPricePaise = inrToPaise(priceNum)
    const customId = `custom-${Date.now()}`
    setDraftItems(prev => [
      ...prev,
      {
        id: customId,
        menuItemId: customId,
        name: trimmed,
        unitPricePaise,
        quantity: qtyNum,
        lineTotalPaise: unitPricePaise * qtyNum,
        isVeg: true,
      },
    ])
    setCustomItemName('')
    setCustomItemPrice('')
    setCustomItemQty('1')
  }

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
        name: item.name,
        unitPricePaise: item.unitPricePaise,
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
        name: item.name,
        unitPricePaise: item.unitPricePaise,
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
              ? `Payment Verified ✓ (${(order.paymentMethod || 'UPI').toUpperCase()})`
              : order.paymentStatus === 'pending_verification'
                ? order.paymentMethod === 'cash'
                  ? 'Cash at Counter Pending'
                  : 'UPI Pending Verification'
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
                  {isEditable ? (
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

                  {isEditable && draftItems.length > 1 && (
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

          {isEditable && (
            <>
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px',
                  borderRadius: '10px',
                  border: '1px dashed rgba(23, 60, 48, 0.25)',
                  background: '#FAF6ED',
                  display: 'grid',
                  gridTemplateColumns: '1fr 78px 60px auto',
                  gap: '6px',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  value={customItemName}
                  onChange={e => setCustomItemName(e.target.value)}
                  placeholder="Custom item (e.g. Packaging)"
                  style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #d4c8ae', fontSize: '12.5px' }}
                />
                <input
                  type="number"
                  min="0"
                  value={customItemPrice}
                  onChange={e => setCustomItemPrice(e.target.value)}
                  placeholder="₹ Price"
                  style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #d4c8ae', fontSize: '12.5px' }}
                />
                <input
                  type="number"
                  min="1"
                  value={customItemQty}
                  onChange={e => setCustomItemQty(e.target.value)}
                  placeholder="Qty"
                  style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #d4c8ae', fontSize: '12.5px' }}
                />
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={handleAddCustomItem}
                >
                  + Add
                </button>
              </div>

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

              {!isPending && (
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  style={{ marginTop: '8px' }}
                  onClick={handleSaveOnly}
                >
                  Save Bill Edits
                </button>
              )}
            </>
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
            {order.status === 'served' && !order.billSentAt && onSendWhatsAppBill && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => onSendWhatsAppBill(order.id)}
              >
                <Receipt size={15} /> Send Bill
              </button>
            )}

            <button
              type="button"
              className="btn-secondary"
              onClick={() => onOpenBill(order)}
            >
              <Receipt size={15} /> Open POS Bill &amp; QR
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
                        `View Invoice & Scan QR to Pay:\n${window.location.origin}/bill/${order.id}${
                          order.viewToken ? `?token=${encodeURIComponent(order.viewToken)}` : ''
                        }\n\n` +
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
              <>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onVerifyPayment(order.id, 'upi')}
                >
                  <CheckCircle2 size={15} /> Verify UPI
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: '#8a6621', borderColor: '#8a6621' }}
                  onClick={() => onVerifyPayment(order.id, 'cash')}
                >
                  <Banknote size={15} /> Verify Cash (Counter)
                </button>
              </>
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
