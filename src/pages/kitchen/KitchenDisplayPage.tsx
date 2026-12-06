import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ChefHat, ArrowLeft, LayoutDashboard, Volume2, VolumeX } from 'lucide-react'
import { playOrderChime } from '../../lib/soundAlert'
import { useOrderStore } from '../../store/orderStore'
import KitchenOrderCard from '../../components/kitchen/KitchenOrderCard'

export default function KitchenDisplayPage() {
  const { orders, transitionOrderStatus } = useOrderStore()
  const [soundEnabled, setSoundEnabled] = useState(true)
  const knownApprovedIdsRef = useRef<Set<string> | null>(null)

  // Strictly only approved, preparing, and ready orders appear in the kitchen queue.
  // Pending-approval orders are NEVER shown in the kitchen.
  const kitchenOrders = useMemo(
    () =>
      orders
        .filter(order =>
          order.status === 'approved' ||
          order.status === 'preparing' ||
          order.status === 'ready'
        )
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  )

  const approvedCount = kitchenOrders.filter(o => o.status === 'approved').length
  const preparingCount = kitchenOrders.filter(o => o.status === 'preparing').length
  const readyCount = kitchenOrders.filter(o => o.status === 'ready').length

  useEffect(() => {
    const approvedIds = new Set(
      kitchenOrders.filter(o => o.status === 'approved').map(o => o.id)
    )
    if (knownApprovedIdsRef.current === null) {
      knownApprovedIdsRef.current = approvedIds
      return
    }
    const hasNew = Array.from(approvedIds).some(id => !knownApprovedIdsRef.current!.has(id))
    knownApprovedIdsRef.current = approvedIds
    if (hasNew && soundEnabled) {
      playOrderChime()
      toast('New kitchen order ready to prepare!', { icon: '🔔' })
    }
  }, [kitchenOrders, soundEnabled])

  const handleAction = (
    orderId: string,
    nextStatus: 'preparing' | 'ready' | 'served',
    message: string
  ) => {
    try {
      transitionOrderStatus(orderId, nextStatus, 'Kitchen Display')
      toast.success(message)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update kitchen order')
    }
  }

  return (
    <div className="kitchen-shell">
      <header className="kitchen-topbar">
        <div className="kitchen-brand">
          <ChefHat size={26} aria-hidden="true" />
          <div>
            <h1>Kitchen Display System</h1>
            <p>Dhruti&apos;s Cafe &amp; Fine Dine · Approved Queue Only</p>
          </div>
        </div>

        <div className="kitchen-counters">
          <span className="k-counter k-counter--approved">Approved: {approvedCount}</span>
          <span className="k-counter k-counter--preparing">Preparing: {preparingCount}</span>
          <span className="k-counter k-counter--ready">Ready: {readyCount}</span>
        </div>

        <div className="kitchen-nav-links">
          <button
            type="button"
            className="kitchen-link-btn"
            onClick={() => setSoundEnabled(prev => !prev)}
            style={{ cursor: 'pointer' }}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
          <Link to="/admin" className="kitchen-link-btn">
            <LayoutDashboard size={15} /> Owner
          </Link>
          <Link to="/" className="kitchen-link-btn">
            <ArrowLeft size={15} /> Menu
          </Link>
        </div>
      </header>

      <main className="kitchen-main">
        {kitchenOrders.length === 0 ? (
          <div className="kitchen-empty">
            <ChefHat size={48} aria-hidden="true" />
            <h2>Kitchen queue is clear</h2>
            <p>Only orders approved by the owner appear here.</p>
          </div>
        ) : (
          <div className="kitchen-grid">
            {kitchenOrders.map(order => (
              <KitchenOrderCard
                key={order.id}
                order={order}
                onStartPreparing={id => handleAction(id, 'preparing', 'Preparation started')}
                onMarkReady={id => handleAction(id, 'ready', 'Order marked ready to serve')}
                onMarkServed={id => handleAction(id, 'served', 'Order marked served')}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
