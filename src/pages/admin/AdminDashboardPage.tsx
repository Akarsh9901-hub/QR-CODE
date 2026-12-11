import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, isToday } from 'date-fns'
import toast from 'react-hot-toast'
import {
  Banknote,
  BarChart3,
  Bell,
  Calendar,
  ChefHat,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  MessageCircle,
  Printer,
  QrCode,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  Utensils,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { restaurantConfig } from '../../config/restaurant'
import { playOrderChime } from '../../lib/soundAlert'
import {
  buildCombinedBillOrder,
  downloadDailyAnalyticsCsv,
  groupUnpaidOrdersByTable,
} from '../../services/tableBillingService'
import { buildUpiPaymentUri } from '../../services/settingsService'
import { useSettingsStore } from '../../store/settingsStore'
import { useServiceRequestStore } from '../../store/serviceRequestStore'
import { formatPaise } from '../../lib/money'
import { isSupabaseConfigured } from '../../lib/supabase'
import type { UpdateMenuItemInput } from '../../services/menuService'
import { useMenuStore } from '../../store/menuStore'
import { useOrderStore } from '../../store/orderStore'
import type { MenuItem } from '../../types'
import type { DemoSession, Order, OrderStatus } from '../../types/ordering'
import FoodVisual from '../../components/FoodVisual'
import StatusBadge from '../../components/shared/StatusBadge'
import OrderReviewDrawer from '../../components/admin/OrderReviewDrawer'
import PrintableBillModal from '../../components/admin/PrintableBillModal'
import MenuEditModal from '../../components/admin/MenuEditModal'
import TransactionStatsChart from '../../components/admin/TransactionStatsChart'
import QrManagementSection from '../../components/admin/QrManagementSection'

type Section =
  | 'overview'
  | 'orders'
  | 'table_orders'
  | 'menu'
  | 'tables'
  | 'analytics'
  | 'billing'
  | 'reports'
  | 'settings'

type Props = {
  session: DemoSession
  onSignOut: () => void
}

const MENU_NAV_ITEMS: Array<{ id: Section; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'table_orders', label: 'Table-Wise Orders', icon: Layers },
  { id: 'menu', label: 'Menu Management', icon: Utensils },
  { id: 'tables', label: 'QR Code Management', icon: QrCode },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
]

const ACCOUNT_NAV_ITEMS: Array<{ id: Section; label: string; icon: typeof Receipt }> = [
  { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const STATUS_FILTERS: Array<{ id: OrderStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending_approval', label: 'Pending Approval' },
  { id: 'approved', label: 'Approved' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'served', label: 'Served' },
  { id: 'completed', label: 'Completed' },
  { id: 'rejected', label: 'Rejected' },
]

export default function AdminDashboardPage({ session, onSignOut }: Props) {
  const [section, setSection] = useState<Section>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [globalSearch, setGlobalSearch] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [billOrder, setBillOrder] = useState<Order | null>(null)
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null)
  const [menuSearch, setMenuSearch] = useState('')
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('all')
  const [menuAvailabilityFilter, setMenuAvailabilityFilter] = useState<
    'all' | 'available' | 'unavailable'
  >('all')

  const {
    orders,
    refreshOrders,
    editPendingOrder,
    transitionOrderStatus,
    markBillSent,
    verifyOrderPayment,
    resetAllDemoOrders,
  } = useOrderStore()

  const {
    categories,
    items: menuItems,
    toggleAvailability,
    updateItem,
  } = useMenuStore()

  const { settings, saveSettings } = useSettingsStore()
  const serviceRequests = useServiceRequestStore(state => state.requests)
  const resolveServiceRequest = useServiceRequestStore(state => state.resolveRequest)
  const openServiceRequests = useMemo(
    () => serviceRequests.filter(r => r.status === 'open'),
    [serviceRequests]
  )
  const knownRequestIdsRef = useRef<Set<string> | null>(null)
  const [upiIdInput, setUpiIdInput] = useState(settings.upiId)
  const [upiPayeeInput, setUpiPayeeInput] = useState(settings.upiPayeeName)
  const [whatsappInput, setWhatsappInput] = useState(settings.whatsappNumber)
  const [autoApproveInput, setAutoApproveInput] = useState(Boolean(settings.autoApproveOrders))
  const [gstEnabledInput, setGstEnabledInput] = useState(Boolean(settings.gstEnabled))
  const [gstRateInput, setGstRateInput] = useState(String(settings.gstRatePercent ?? 5))
  const [requireSignedQrInput, setRequireSignedQrInput] = useState(Boolean(settings.requireSignedQr))
  const [includeAmountInUpiQrInput, setIncludeAmountInUpiQrInput] = useState(
    Boolean(settings.includeAmountInUpiQr)
  )
  const [soundEnabled, setSoundEnabled] = useState(true)
  const knownOrderIdsRef = useRef<Set<string> | null>(null)

  useEffect(() => {
    setUpiIdInput(settings.upiId)
    setUpiPayeeInput(settings.upiPayeeName)
    setWhatsappInput(settings.whatsappNumber)
    setAutoApproveInput(Boolean(settings.autoApproveOrders))
    setGstEnabledInput(Boolean(settings.gstEnabled))
    setGstRateInput(String(settings.gstRatePercent ?? 5))
    setRequireSignedQrInput(Boolean(settings.requireSignedQr))
    setIncludeAmountInUpiQrInput(Boolean(settings.includeAmountInUpiQr))
  }, [settings])

  useEffect(() => {
    const currentIds = new Set(orders.map(o => o.id))
    if (knownOrderIdsRef.current === null) {
      knownOrderIdsRef.current = currentIds
      return
    }
    const hasNewOrder = orders.some(
      o => !knownOrderIdsRef.current!.has(o.id) && !['rejected', 'cancelled'].includes(o.status)
    )
    knownOrderIdsRef.current = currentIds
    if (hasNewOrder && soundEnabled) {
      playOrderChime()
      toast('New order received!', { icon: '🔔' })
    }
  }, [orders, soundEnabled])

  useEffect(() => {
    const openIds = new Set(openServiceRequests.map(r => r.id))
    if (knownRequestIdsRef.current === null) {
      knownRequestIdsRef.current = openIds
      return
    }
    const newReq = openServiceRequests.find(r => !knownRequestIdsRef.current!.has(r.id))
    knownRequestIdsRef.current = openIds
    if (newReq && soundEnabled) {
      playOrderChime()
      const label =
        newReq.type === 'water'
          ? 'needs Water'
          : newReq.type === 'bill'
            ? 'requested Bill'
            : 'called Waiter'
      toast(`Table ${newReq.tableNumber} ${label}!`, { icon: '🛎️' })
    }
  }, [openServiceRequests, soundEnabled])

  const selectedOrder = useMemo(
    () => orders.find(order => order.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  )

  const stats = useMemo(() => {
    const todayOrders = orders.filter(order => isToday(new Date(order.createdAt)))
    const validSalesOrders = todayOrders.filter(
      o => !['pending_approval', 'rejected', 'cancelled'].includes(o.status)
    )
    const pendingOrders = orders.filter(o => o.status === 'pending_approval')
    const pendingValuePaise = pendingOrders.reduce((sum, o) => sum + o.bill.totalPaise, 0)
    const todaySalesPaise = validSalesOrders.reduce((sum, o) => sum + o.bill.totalPaise, 0)
    const avgOrderPaise =
      validSalesOrders.length > 0 ? Math.round(todaySalesPaise / validSalesOrders.length) : 0

    return {
      todaySalesPaise,
      validSalesCount: validSalesOrders.length,
      pendingValuePaise,
      totalOrders: orders.length,
      pendingApprovals: pendingOrders.length,
      approvedOrders: orders.filter(o => o.status === 'approved').length,
      preparingOrders: orders.filter(o => o.status === 'preparing').length,
      completedOrders: orders.filter(o => o.status === 'completed' || o.status === 'served').length,
      avgOrderPaise,
    }
  }, [orders])

  const countsByStatus = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length }
    for (const order of orders) {
      counts[order.status] = (counts[order.status] || 0) + 1
    }
    return counts
  }, [orders])

  const pendingQueueOrders = useMemo(
    () => orders.filter(o => o.status === 'pending_approval'),
    [orders]
  )

  const tableOrderGroups = useMemo(() => groupUnpaidOrdersByTable(orders), [orders])

  const topSellingDishes = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenuePaise: number }>()
    for (const order of orders) {
      if (['rejected', 'cancelled'].includes(order.status)) continue
      for (const line of order.items) {
        const existing = map.get(line.menuItemId) || {
          name: line.name,
          qty: 0,
          revenuePaise: 0,
        }
        existing.qty += line.quantity
        existing.revenuePaise += line.lineTotalPaise
        map.set(line.menuItemId, existing)
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10)
  }, [orders])

  const paymentAnalytics = useMemo(() => {
    const verifiedOrders = orders
      .filter(o => o.paymentStatus === 'verified' || o.status === 'completed')
      .sort(
        (a, b) =>
          new Date(b.paidAt || b.updatedAt || b.createdAt).getTime() -
          new Date(a.paidAt || a.updatedAt || a.createdAt).getTime()
      )

    let todayUpiPaise = 0
    let todayUpiCount = 0
    let todayCashPaise = 0
    let todayCashCount = 0
    let allUpiPaise = 0
    let allCashPaise = 0

    const dailyMap = new Map<
      string,
      {
        dateKey: string
        dateLabel: string
        orderCount: number
        upiPaise: number
        cashPaise: number
        totalPaise: number
      }
    >()

    for (const order of verifiedOrders) {
      const paidDate = new Date(order.paidAt || order.updatedAt || order.createdAt)
      const isCash = order.paymentMethod === 'cash'
      const amt = order.bill.totalPaise

      if (isCash) {
        allCashPaise += amt
      } else {
        allUpiPaise += amt
      }

      if (isToday(paidDate)) {
        if (isCash) {
          todayCashPaise += amt
          todayCashCount += 1
        } else {
          todayUpiPaise += amt
          todayUpiCount += 1
        }
      }

      const dateKey = format(paidDate, 'yyyy-MM-dd')
      const existing = dailyMap.get(dateKey) || {
        dateKey,
        dateLabel: format(paidDate, 'dd MMM yyyy (EEE)'),
        orderCount: 0,
        upiPaise: 0,
        cashPaise: 0,
        totalPaise: 0,
      }
      existing.orderCount += 1
      if (isCash) {
        existing.cashPaise += amt
      } else {
        existing.upiPaise += amt
      }
      existing.totalPaise += amt
      dailyMap.set(dateKey, existing)
    }

    const pendingCollectionPaise = orders
      .filter(
        o =>
          !['rejected', 'cancelled', 'completed'].includes(o.status) &&
          o.paymentStatus !== 'verified'
      )
      .reduce((sum, o) => sum + o.bill.totalPaise, 0)

    const dailyRows = Array.from(dailyMap.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    )

    return {
      verifiedOrders,
      todayUpiPaise,
      todayUpiCount,
      todayCashPaise,
      todayCashCount,
      todayTotalPaise: todayUpiPaise + todayCashPaise,
      allUpiPaise,
      allCashPaise,
      allTotalPaise: allUpiPaise + allCashPaise,
      pendingCollectionPaise,
      dailyRows,
    }
  }, [orders])

  const menuPerformanceRows = useMemo(() => {
    const qtyByItemId = new Map<string, number>()
    for (const order of orders) {
      if (['rejected', 'cancelled'].includes(order.status)) continue
      for (const line of order.items) {
        qtyByItemId.set(line.menuItemId, (qtyByItemId.get(line.menuItemId) || 0) + line.quantity)
      }
    }

    const sorted = [...menuItems].sort((a, b) => {
      const qa = qtyByItemId.get(a.id) || 0
      const qb = qtyByItemId.get(b.id) || 0
      if (qb !== qa) return qb - qa
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0)
    })

    const top = sorted.slice(0, 5)
    const maxQty = Math.max(1, ...top.map(item => qtyByItemId.get(item.id) || 0))

    return top.map(item => {
      const orderedQty = qtyByItemId.get(item.id) || 0
      const isAvail = item.isAvailable !== false && item.available !== false
      const barPct = orderedQty > 0 ? Math.round((orderedQty / maxQty) * 100) : isAvail ? 100 : 18
      return {
        item,
        orderedQty,
        isAvail,
        barPct,
      }
    })
  }, [menuItems, orders])

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return orders.filter(order => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false
      if (!q) return true
      const itemsText = order.items.map(i => i.name.toLowerCase()).join(' ')
      return (
        order.orderReference.toLowerCase().includes(q) ||
        (order.tableNumber || '').toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        itemsText.includes(q)
      )
    })
  }, [orders, statusFilter, searchQuery])

  const filteredMenuItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase()
    return menuItems.filter(item => {
      if (menuCategoryFilter !== 'all' && item.category !== menuCategoryFilter) return false
      const isAvail = item.isAvailable !== false && item.available !== false
      if (menuAvailabilityFilter === 'available' && !isAvail) return false
      if (menuAvailabilityFilter === 'unavailable' && isAvail) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      )
    })
  }, [menuItems, menuSearch, menuCategoryFilter, menuAvailabilityFilter])

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = globalSearch.trim()
    if (!q) return
    if (q.toUpperCase().startsWith('DHR') || q.toLowerCase().includes('table')) {
      setSearchQuery(q)
      setStatusFilter('all')
      setSection('orders')
    } else {
      setMenuSearch(q)
      setSection('menu')
    }
  }

  const handleSaveEdits = (
    orderId: string,
    items: Array<{ menuItemId: string; quantity: number; instructions?: string }>,
    discountPaise: number
  ) => {
    try {
      editPendingOrder(orderId, items, discountPaise)
      toast.success('Order updated')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update order')
    }
  }

  const handleApprove = (orderId: string) => {
    try {
      transitionOrderStatus(
        orderId,
        'approved',
        session.displayName,
        'Approved by owner; routed to kitchen.'
      )
      toast.success('Order approved & sent to Kitchen Display!')
      setSelectedOrderId(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to approve order')
    }
  }

  const handleReject = (orderId: string, reason: string) => {
    try {
      transitionOrderStatus(orderId, 'rejected', session.displayName, reason)
      toast.success('Order rejected')
      setSelectedOrderId(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to reject order')
    }
  }

  const handleToggleAvailability = (itemId: string, current: boolean) => {
    try {
      toggleAvailability(itemId, !current)
      toast.success(`Dish marked ${!current ? 'AVAILABLE' : 'UNAVAILABLE'}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to update availability')
    }
  }

  const handleSaveMenuItem = (itemId: string, updates: UpdateMenuItemInput) => {
    try {
      const updated = updateItem(itemId, updates)
      setEditingDish(null)
      toast.success(`Saved changes to ${updated.name}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save dish')
    }
  }

  const formatItemsSummary = (order: Order) =>
    order.items.map(i => `${i.quantity}× ${i.name}`).join(', ')

  const activeSectionTitle =
    [...MENU_NAV_ITEMS, ...ACCOUNT_NAV_ITEMS].find(i => i.id === section)?.label || 'Overview'

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-head">
          <div className="admin-brand">
            <span className="brand-mark">D</span>
            <div>
              <strong>{restaurantConfig.shortName}</strong>
              <small>OWNER PORTAL</small>
            </div>
          </div>
          <button
            type="button"
            className="icon-button mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Owner dashboard sections">
          <span className="sidebar-group-label">MENU</span>
          {MENU_NAV_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={section === item.id ? 'admin-nav-item active' : 'admin-nav-item'}
                onClick={() => {
                  setSection(item.id)
                  setSidebarOpen(false)
                }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
                {item.id === 'orders' && stats.pendingApprovals > 0 && (
                  <b className="nav-badge">{stats.pendingApprovals}</b>
                )}
              </button>
            )
          })}

          <span className="sidebar-group-label">OPERATIONS</span>
          {ACCOUNT_NAV_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                className={section === item.id ? 'admin-nav-item active' : 'admin-nav-item'}
                onClick={() => {
                  setSection(item.id)
                  setSidebarOpen(false)
                }}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <Link to="/kitchen" className="admin-side-link">
            <ChefHat size={15} /> Kitchen Display <ExternalLink size={12} />
          </Link>
          <Link to="/?table=01" className="admin-side-link">
            <QrCode size={15} /> Customer Menu <ExternalLink size={12} />
          </Link>
          <button type="button" className="admin-signout-btn" onClick={onSignOut}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="icon-button mobile-only"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <MenuIcon size={18} />
            </button>
            <div className="topbar-title-group">
              <h1>{activeSectionTitle}</h1>
              <span className="owner-role-tag">OWNER · DEMO</span>
            </div>

            <form className="topbar-global-search" onSubmit={handleGlobalSearchSubmit}>
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder="Search dish, order ref, table..."
                aria-label="Global search"
              />
            </form>
          </div>

          <div className="admin-topbar-right">
            <div className="topbar-date-chip">
              <Calendar size={14} aria-hidden="true" />
              <span>{format(new Date(), 'EEE, dd MMM yyyy')}</span>
            </div>

            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => {
                setStatusFilter('pending_approval')
                setSection('orders')
              }}
              aria-label={`Pending approvals: ${stats.pendingApprovals}`}
              title="View pending approvals"
            >
              <Bell size={16} />
              {stats.pendingApprovals > 0 && <b>{stats.pendingApprovals}</b>}
            </button>

            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => {
                refreshOrders()
                toast.success('Orders refreshed')
              }}
              aria-label="Refresh dashboard"
              title="Refresh"
            >
              <RefreshCw size={15} />
            </button>

            <div className="topbar-owner-chip" title="Local demo session">
              <span>{session.displayName.slice(0, 1).toUpperCase()}</span>
              <small>{session.displayName}</small>
            </div>
          </div>
        </header>

        <div className="admin-content">
          {openServiceRequests.length > 0 && (
            <div
              className="admin-panel"
              style={{
                marginBottom: '16px',
                borderColor: 'rgba(182, 150, 88, 0.55)',
                background: '#FAF6ED',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <strong style={{ fontSize: '14px', color: '#173C30' }}>
                  🛎️ Active Table Requests ({openServiceRequests.length})
                </strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {openServiceRequests.map(req => (
                    <div
                      key={req.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '6px 10px',
                        borderRadius: '999px',
                        background: '#fff',
                        border: '1px solid rgba(23, 60, 48, 0.2)',
                        fontSize: '12.5px',
                      }}
                    >
                      <strong>Table {req.tableNumber}</strong>
                      <span>
                        {req.type === 'water'
                          ? 'Need Water'
                          : req.type === 'bill'
                            ? 'Bring Bill'
                            : 'Call Waiter'}
                      </span>
                      <button
                        type="button"
                        className="btn-primary btn-sm"
                        onClick={() => resolveServiceRequest(req.id)}
                      >
                        Done ✓
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'overview' && (
            <>
              {/* Row 1: 3-Column Hero Summary Cards (1 Forest Green + 2 White) */}
              <div className="restoo-hero-cards">
                <section className="hero-stat-card hero-stat-card--green">
                  <div className="hero-stat-top">
                    <span className="stat-icon-box stat-icon-box--light">
                      <IndianRupee size={18} />
                    </span>
                    <span className="stat-tag">Local Demo</span>
                  </div>
                  <span className="hero-stat-label">Today&apos;s Sales</span>
                  <strong className="hero-stat-value">{formatPaise(stats.todaySalesPaise)}</strong>
                  <small className="hero-stat-sub">
                    {stats.validSalesCount} approved &amp; active orders today
                  </small>
                </section>

                <section className="hero-stat-card">
                  <div className="hero-stat-top">
                    <span className="stat-icon-box">
                      <Clock size={18} />
                    </span>
                    <button
                      type="button"
                      className="stat-link-btn"
                      onClick={() => {
                        setStatusFilter('pending_approval')
                        setSection('orders')
                      }}
                    >
                      Review →
                    </button>
                  </div>
                  <span className="hero-stat-label">Pending Approvals</span>
                  <strong className="hero-stat-value">{stats.pendingApprovals}</strong>
                  <small className="hero-stat-sub">
                    {formatPaise(stats.pendingValuePaise)} awaiting owner approval
                  </small>
                </section>

                <section className="hero-stat-card">
                  <div className="hero-stat-top">
                    <span className="stat-icon-box">
                      <ShoppingBag size={18} />
                    </span>
                    <span className="stat-tag muted">AOV {formatPaise(stats.avgOrderPaise)}</span>
                  </div>
                  <span className="hero-stat-label">Total Orders</span>
                  <strong className="hero-stat-value">{stats.totalOrders}</strong>
                  <small className="hero-stat-sub">
                    {stats.approvedOrders} approved · {stats.preparingOrders} preparing ·{' '}
                    {stats.completedOrders} done
                  </small>
                </section>
              </div>

              {/* Row 2: 2-Column Split (Transaction Stats + Menu Performance) */}
              <div className="restoo-analytics-split">
                <TransactionStatsChart
                  orders={orders}
                  onShowAll={() => setSection('orders')}
                />

                <section className="admin-panel menu-perf-panel" aria-label="Menu performance">
                  <div className="panel-header">
                    <div>
                      <h2>Menu Performance</h2>
                      <span className="panel-note">
                        {orders.length > 0
                          ? 'Top ordered dishes in local session'
                          : 'Signature catalog readiness'}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setSection('menu')}
                    >
                      Show All
                    </button>
                  </div>

                  <div className="menu-perf-list">
                    {menuPerformanceRows.map(({ item, orderedQty, isAvail, barPct }) => (
                      <div key={item.id} className="menu-perf-row">
                        <div className="menu-perf-thumb">
                          <FoodVisual item={item} size="thumb" />
                        </div>
                        <div className="menu-perf-info">
                          <div className="menu-perf-title-line">
                            <strong>{item.name}</strong>
                            <span>
                              {orderedQty > 0
                                ? `${orderedQty} ordered`
                                : isAvail
                                  ? 'Available'
                                  : 'Unavailable'}
                            </span>
                          </div>
                          <div className="menu-perf-bar-track">
                            <div
                              className={`menu-perf-bar-fill ${!isAvail ? 'is-unavail' : ''}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>
                        <strong className="menu-perf-price">₹{item.price}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Row 3: Pending Approval Queue Table */}
              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Pending Approval Queue ({pendingQueueOrders.length})</h2>
                    <span className="panel-note">
                      Orders must be approved here before reaching the Kitchen Display.
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setSection('orders')}
                  >
                    View all orders ({stats.totalOrders})
                  </button>
                </div>

                {pendingQueueOrders.length === 0 ? (
                  <p className="panel-empty">
                    No orders waiting for approval. Customer orders from{' '}
                    <Link to="/?table=01">Table 01</Link> appear here first before reaching the
                    kitchen.
                  </p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order Ref</th>
                          <th>Table</th>
                          <th>Ordered Items</th>
                          <th>Total</th>
                          <th>Time</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingQueueOrders.map(order => (
                          <tr key={order.id}>
                            <td className="order-ref-cell">{order.orderReference}</td>
                            <td>{order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'}</td>
                            <td className="order-items-cell">{formatItemsSummary(order)}</td>
                            <td className="order-total-cell">{formatPaise(order.bill.totalPaise)}</td>
                            <td>{format(new Date(order.createdAt), 'h:mm a')}</td>
                            <td>
                              <button
                                type="button"
                                className="btn-primary btn-sm"
                                onClick={() => setSelectedOrderId(order.id)}
                              >
                                Review &amp; Approve
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {section === 'orders' && (
            <div className="admin-panel">
              <div className="panel-toolbar">
                <input
                  type="search"
                  className="admin-search"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search order ref, table, dish, guest..."
                  aria-label="Search orders"
                />
              </div>

              <div className="admin-filter-pills" role="tablist" aria-label="Filter orders by status">
                {STATUS_FILTERS.map(filter => (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={statusFilter === filter.id}
                    className={
                      statusFilter === filter.id
                        ? 'admin-filter-pill active'
                        : 'admin-filter-pill'
                    }
                    onClick={() => setStatusFilter(filter.id)}
                  >
                    <span>{filter.label}</span>
                    <b>{countsByStatus[filter.id] || 0}</b>
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <p className="panel-empty">No matching orders found.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Table</th>
                        <th>Items</th>
                        <th>Status</th>
                        <th>Total</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map(order => (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrderId(order.id)}
                          className="clickable-row"
                        >
                          <td className="order-ref-cell">{order.orderReference}</td>
                          <td>{order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'}</td>
                          <td className="order-items-cell">{formatItemsSummary(order)}</td>
                          <td>
                            <StatusBadge status={order.status} />
                          </td>
                          <td className="order-total-cell">{formatPaise(order.bill.totalPaise)}</td>
                          <td>{format(new Date(order.createdAt), 'dd MMM, h:mm a')}</td>
                          <td className="table-actions" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setSelectedOrderId(order.id)}
                            >
                              Details
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setBillOrder(order)}
                              aria-label={`Print bill for ${order.orderReference}`}
                            >
                              <Printer size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {section === 'menu' && (
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>
                    Menu Management ({filteredMenuItems.length} of {menuItems.length} dishes)
                  </h2>
                  <span className="panel-note">
                    Edits &amp; availability sync locally across same-origin tabs (not across devices).
                  </span>
                </div>
              </div>

              <div className="panel-toolbar">
                <input
                  type="search"
                  className="admin-search"
                  value={menuSearch}
                  onChange={e => setMenuSearch(e.target.value)}
                  placeholder="Search dish name, category, description..."
                  aria-label="Search menu dishes"
                />
                <select
                  className="admin-select"
                  value={menuCategoryFilter}
                  onChange={e => setMenuCategoryFilter(e.target.value)}
                  aria-label="Filter menu by category"
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-filter-pills" role="tablist" aria-label="Filter by availability">
                {(['all', 'available', 'unavailable'] as const).map(filter => (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={menuAvailabilityFilter === filter}
                    className={
                      menuAvailabilityFilter === filter
                        ? 'admin-filter-pill active'
                        : 'admin-filter-pill'
                    }
                    onClick={() => setMenuAvailabilityFilter(filter)}
                  >
                    <span>
                      {filter === 'all'
                        ? 'All Dishes'
                        : filter === 'available'
                          ? 'Available'
                          : 'Unavailable'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Dish</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMenuItems.map(item => {
                      const isAvail = item.isAvailable !== false && item.available !== false
                      return (
                        <tr key={item.id}>
                          <td>
                            <span className="order-ref-cell">{item.name}</span>
                            {item.featured && <span className="mini-tag">Signature</span>}
                            {item.needsPriceReview && (
                              <span className="mini-tag warn">Verify Price</span>
                            )}
                          </td>
                          <td>
                            {categories.find(c => c.id === item.category)?.name || item.category}
                          </td>
                          <td className="order-total-cell">₹{item.price}</td>
                          <td>
                            <button
                              type="button"
                              className={`avail-toggle-btn ${isAvail ? 'is-avail' : 'is-unavail'}`}
                              onClick={() => handleToggleAvailability(item.id, isAvail)}
                            >
                              {isAvail ? 'AVAILABLE' : 'UNAVAILABLE'}
                            </button>
                          </td>
                          <td className="table-actions">
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setEditingDish(item)}
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'tables' && <QrManagementSection orders={orders} />}

          {section === 'table_orders' && (
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>Table-Wise Orders &amp; Combined Billing</h2>
                  <span className="panel-note">
                    All open/unpaid orders from the same table are grouped together into one running
                    table bill
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  {stats.pendingApprovals > 0 && (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => {
                        const pending = orders.filter(o => o.status === 'pending_approval')
                        for (const ord of pending) {
                          transitionOrderStatus(
                            ord.id,
                            'approved',
                            session.displayName,
                            'Batch approved by owner; sent to kitchen.'
                          )
                        }
                        toast.success(`Approved ${pending.length} pending order(s) & sent to Kitchen!`)
                      }}
                    >
                      Approve All ({stats.pendingApprovals})
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => setSoundEnabled(prev => !prev)}
                  >
                    {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                    {soundEnabled ? 'Sound On' : 'Muted'}
                  </button>
                </div>
              </div>

              {tableOrderGroups.length === 0 ? (
                <p className="empty-admin-note">
                  No open table orders right now. When guests order from a table, their orders and
                  combined running bill will appear here.
                </p>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {tableOrderGroups.map(group => {
                    const combinedOrder = buildCombinedBillOrder(group)
                    const pendingOrders = group.orders.filter(o => o.status === 'pending_approval')
                    const anyBillUnsent = group.orders.some(o => !o.billSentAt)
                    const handleSendTableBill = () => {
                      for (const ord of group.orders) {
                        if (!ord.billSentAt) {
                          markBillSent(ord.id, session.displayName)
                        }
                      }
                      toast.success(`Bill sent to Table ${group.tableNumber}!`)
                    }
                    const handleApproveTable = () => {
                      for (const ord of pendingOrders) {
                        transitionOrderStatus(
                          ord.id,
                          'approved',
                          session.displayName,
                          'Approved all table orders; sent to kitchen.'
                        )
                      }
                      toast.success(
                        `Table ${group.tableNumber}: Approved ${pendingOrders.length} order(s) & sent to Kitchen!`
                      )
                    }
                    const handleVerifyTable = (method: 'upi' | 'cash') => {
                      for (const ord of group.orders) {
                        verifyOrderPayment(ord.id, session.displayName, method)
                      }
                      toast.success(
                        `Table ${group.tableNumber}: Verified ${group.orders.length} order(s) via ${
                          method === 'cash' ? 'Cash (Counter)' : 'UPI'
                        }`
                      )
                    }

                    return (
                      <article
                        key={group.tableKey}
                        style={{
                          borderRadius: '14px',
                          border: '1px solid rgba(23, 60, 48, 0.2)',
                          background: '#FAF6ED',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <strong style={{ fontSize: '16px', color: '#173C30' }}>
                              {group.tableNumber === 'Walk-in'
                                ? 'Walk-in'
                                : `Table ${group.tableNumber}`}
                            </strong>
                            <div style={{ fontSize: '12px', color: '#625849' }}>
                              {group.orders.length} {group.orders.length === 1 ? 'order' : 'orders'}
                              {group.customerName ? ` · ${group.customerName}` : ''}
                              {group.customerPhone ? ` (${group.customerPhone})` : ''}
                            </div>
                          </div>
                          <strong style={{ fontSize: '17px', color: '#173C30' }}>
                            {formatPaise(group.totalPaise)}
                          </strong>
                        </div>

                        {group.hasPendingVerification && (
                          <div
                            style={{
                              padding: '6px 10px',
                              borderRadius: '8px',
                              background: 'rgba(182, 150, 88, 0.2)',
                              color: '#8a6621',
                              fontSize: '12px',
                              fontWeight: 700,
                            }}
                          >
                            {group.pendingMethod === 'cash'
                              ? 'Cash at Counter Pending Confirmation'
                              : 'UPI Payment Pending Verification'}
                          </div>
                        )}

                        <div
                          style={{
                            borderTop: '1px dashed #d4c8ae',
                            borderBottom: '1px dashed #d4c8ae',
                            padding: '10px 0',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          {group.orders.map(ord => (
                            <div
                              key={ord.id}
                              onClick={() => setSelectedOrderId(ord.id)}
                              style={{
                                cursor: 'pointer',
                                padding: '6px 8px',
                                borderRadius: '8px',
                                background: '#fff',
                                border: '1px solid rgba(23, 60, 48, 0.1)',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  fontSize: '12px',
                                  marginBottom: '4px',
                                }}
                              >
                                <span style={{ fontWeight: 700 }}>
                                  {ord.orderReference} · {format(new Date(ord.createdAt), 'h:mm a')}
                                </span>
                                <StatusBadge status={ord.status} />
                              </div>
                              <div style={{ fontSize: '12.5px', color: '#302B25' }}>
                                {ord.items.map(i => `${i.quantity}× ${i.name}`).join(', ')}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {pendingOrders.length > 0 && (
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={handleApproveTable}
                            >
                              Approve All ({pendingOrders.length})
                            </button>
                          )}
                          {anyBillUnsent && (
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={handleSendTableBill}
                            >
                              <Receipt size={13} /> Send Bill
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => setBillOrder(combinedOrder)}
                          >
                            <Receipt size={13} /> Combined POS Bill &amp; QR
                          </button>

                          {group.customerPhone && (
                            <a
                              href={`https://wa.me/91${group.customerPhone}?text=${encodeURIComponent(
                                `*${restaurantConfig.name} — Combined Table Bill*\n` +
                                  `Table: *${group.tableNumber}* (${group.orders.length} orders)\n` +
                                  `Guest: ${group.customerName || 'Guest'}\n` +
                                  `------------------------------\n` +
                                  group.combinedItems
                                    .map(i => `${i.quantity} × ${i.name} — ${formatPaise(i.lineTotalPaise)}`)
                                    .join('\n') +
                                  `\n------------------------------\n` +
                                  `*Total Payable: ${formatPaise(group.totalPaise)}*\n` +
                                  `UPI ID: ${settings.upiId}\n\n` +
                                  `Thank you for dining with us!`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-secondary btn-sm"
                            >
                              <MessageCircle size={13} /> WhatsApp Table Bill
                            </a>
                          )}

                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => handleVerifyTable('upi')}
                          >
                            Verify All UPI
                          </button>
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            style={{ background: '#8a6621', borderColor: '#8a6621' }}
                            onClick={() => handleVerifyTable('cash')}
                          >
                            Verify All Cash
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'analytics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Daily Earnings &amp; Payment Analytics</h2>
                    <span className="panel-note">
                      Live breakdown of verified money received via UPI / QR vs. Cash at Counter
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    disabled={paymentAnalytics.dailyRows.length === 0}
                    onClick={() => {
                      downloadDailyAnalyticsCsv(paymentAnalytics.dailyRows)
                      toast.success('Exported daily earnings CSV')
                    }}
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>

                <div className="kpi-grid">
                  <div className="kpi-card">
                    <span>Today&apos;s Total Received</span>
                    <strong>{formatPaise(paymentAnalytics.todayTotalPaise)}</strong>
                    <small>
                      {paymentAnalytics.todayUpiCount + paymentAnalytics.todayCashCount} paid orders
                      today
                    </small>
                  </div>

                  <div className="kpi-card">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Smartphone size={14} /> Today&apos;s UPI / QR
                    </span>
                    <strong style={{ color: '#173C30' }}>
                      {formatPaise(paymentAnalytics.todayUpiPaise)}
                    </strong>
                    <small>{paymentAnalytics.todayUpiCount} UPI / QR payments</small>
                  </div>

                  <div className="kpi-card">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Banknote size={14} /> Today&apos;s Cash (Counter)
                    </span>
                    <strong style={{ color: '#8a6621' }}>
                      {formatPaise(paymentAnalytics.todayCashPaise)}
                    </strong>
                    <small>{paymentAnalytics.todayCashCount} cash payments</small>
                  </div>

                  <div className="kpi-card">
                    <span>Pending / Unverified Bills</span>
                    <strong>{formatPaise(paymentAnalytics.pendingCollectionPaise)}</strong>
                    <small>
                      All-time verified: {formatPaise(paymentAnalytics.allTotalPaise)} (UPI:{' '}
                      {formatPaise(paymentAnalytics.allUpiPaise)} · Cash:{' '}
                      {formatPaise(paymentAnalytics.allCashPaise)})
                    </small>
                  </div>
                </div>
              </div>

              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Date-Wise Daily Earnings</h2>
                    <span className="panel-note">
                      Track UPI / QR and Cash collections per day
                    </span>
                  </div>
                </div>

                {paymentAnalytics.dailyRows.length === 0 ? (
                  <p className="empty-admin-note">
                    No verified payments yet. Verify UPI or Cash payments on served orders to see
                    daily earnings here.
                  </p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Paid Orders</th>
                          <th>UPI / QR Received</th>
                          <th>Cash (Counter) Received</th>
                          <th>Total Daily Earnings</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentAnalytics.dailyRows.map(row => (
                          <tr key={row.dateKey}>
                            <td className="order-ref-cell">{row.dateLabel}</td>
                            <td>{row.orderCount}</td>
                            <td style={{ color: '#173C30', fontWeight: 700 }}>
                              {formatPaise(row.upiPaise)}
                            </td>
                            <td style={{ color: '#8a6621', fontWeight: 700 }}>
                              {formatPaise(row.cashPaise)}
                            </td>
                            <td className="order-total-cell">{formatPaise(row.totalPaise)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Top-Selling Dishes</h2>
                    <span className="panel-note">Most ordered dishes across active &amp; completed orders</span>
                  </div>
                </div>

                {topSellingDishes.length === 0 ? (
                  <p className="empty-admin-note">No dish sales recorded yet.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Dish</th>
                          <th>Qty Sold</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topSellingDishes.map(dish => (
                          <tr key={dish.name}>
                            <td className="order-ref-cell">{dish.name}</td>
                            <td>{dish.qty}</td>
                            <td className="order-total-cell">{formatPaise(dish.revenuePaise)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Verified Payment Log</h2>
                    <span className="panel-note">Recent UPI / QR and Cash settlements</span>
                  </div>
                </div>

                {paymentAnalytics.verifiedOrders.length === 0 ? (
                  <p className="empty-admin-note">No verified transactions recorded yet.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order Ref</th>
                          <th>Table</th>
                          <th>Guest</th>
                          <th>Payment Mode</th>
                          <th>Verified At</th>
                          <th>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paymentAnalytics.verifiedOrders.slice(0, 30).map(order => {
                          const isCash = order.paymentMethod === 'cash'
                          return (
                            <tr
                              key={order.id}
                              onClick={() => setSelectedOrderId(order.id)}
                              style={{ cursor: 'pointer' }}
                            >
                              <td className="order-ref-cell">{order.orderReference}</td>
                              <td>
                                {order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'}
                              </td>
                              <td>{order.customerName || 'Guest'}</td>
                              <td>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '3px 9px',
                                    borderRadius: '999px',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    background: isCash
                                      ? 'rgba(182, 150, 88, 0.16)'
                                      : 'rgba(23, 60, 48, 0.12)',
                                    color: isCash ? '#8a6621' : '#173C30',
                                  }}
                                >
                                  {isCash ? 'CASH (COUNTER)' : 'UPI / QR'}
                                </span>
                              </td>
                              <td>
                                {format(
                                  new Date(order.paidAt || order.updatedAt || order.createdAt),
                                  'dd MMM, h:mm a'
                                )}
                              </td>
                              <td className="order-total-cell">
                                {formatPaise(order.bill.totalPaise)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'billing' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {tableOrderGroups.length > 0 && (
                <div className="admin-panel">
                  <div className="panel-header">
                    <div>
                      <h2>Table-Wise Combined Bills</h2>
                      <span className="panel-note">
                        Combined running bills across multiple orders from the same table
                      </span>
                    </div>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Table</th>
                          <th>Orders</th>
                          <th>Items</th>
                          <th>Combined Total</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableOrderGroups.map(group => (
                          <tr key={group.tableKey}>
                            <td className="order-ref-cell">
                              {group.tableNumber === 'Walk-in'
                                ? 'Walk-in'
                                : `Table ${group.tableNumber}`}
                            </td>
                            <td>{group.orders.length}</td>
                            <td>
                              {group.combinedItems
                                .map(i => `${i.quantity}× ${i.name}`)
                                .join(', ')}
                            </td>
                            <td className="order-total-cell">{formatPaise(group.totalPaise)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn-primary btn-sm"
                                onClick={() => setBillOrder(buildCombinedBillOrder(group))}
                              >
                                <Printer size={13} /> Combined Bill &amp; QR
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="admin-panel">
                <div className="panel-header">
                  <div>
                    <h2>Billing &amp; Printable Receipts</h2>
                    <span className="panel-note">Open a printable POS receipt per order</span>
                  </div>
                </div>
              {orders.length === 0 ? (
                <p className="panel-empty">No orders yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Table</th>
                        <th>Status</th>
                        <th>Subtotal</th>
                        <th>Discount</th>
                        <th>Total</th>
                        <th>Bill</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(order => (
                        <tr key={order.id}>
                          <td className="order-ref-cell">{order.orderReference}</td>
                          <td>{order.tableNumber ? `Table ${order.tableNumber}` : 'Walk-in'}</td>
                          <td>
                            <StatusBadge status={order.status} />
                          </td>
                          <td>{formatPaise(order.bill.subtotalPaise)}</td>
                          <td>{formatPaise(order.bill.discountPaise)}</td>
                          <td className="order-total-cell">{formatPaise(order.bill.totalPaise)}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setBillOrder(order)}
                            >
                              <Printer size={13} /> Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              </div>
            </div>
          )}

          {section === 'reports' && (
            <div className="admin-panel">
              <div className="panel-header">
                <div>
                  <h2>Local Session Summary</h2>
                  <span className="panel-note">
                    Calculated strictly from actual localStorage orders
                  </span>
                </div>
              </div>
              <div className="kpi-grid">
                <div className="kpi-card">
                  <span>Approved + Active Revenue</span>
                  <strong>{formatPaise(stats.todaySalesPaise)}</strong>
                </div>
                <div className="kpi-card">
                  <span>Rejected Orders</span>
                  <strong>{orders.filter(o => o.status === 'rejected').length}</strong>
                </div>
                <div className="kpi-card">
                  <span>Cancelled Orders</span>
                  <strong>{orders.filter(o => o.status === 'cancelled').length}</strong>
                </div>
              </div>
            </div>
          )}

          {section === 'settings' && (
            <div className="admin-panel">
              <h2>Restaurant &amp; System Settings</h2>
              <div className="settings-list">
                <div>
                  <strong>Restaurant:</strong> {restaurantConfig.name}
                </div>
                <div>
                  <strong>Address:</strong> {restaurantConfig.address}
                </div>
                <div>
                  <strong>Google Review Link (Fixed):</strong>{' '}
                  <a
                    href={restaurantConfig.googleReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#173C30', textDecoration: 'underline', wordBreak: 'break-all' }}
                  >
                    {restaurantConfig.googleReviewUrl}
                  </a>
                </div>
                <div>
                  <strong>Persistence Mode:</strong>{' '}
                  {isSupabaseConfigured
                    ? 'Supabase configured in .env.local (local demo repository active until backend switch)'
                    : 'Local browser localStorage only (single-origin, not shared across devices)'}
                </div>
              </div>

              <div
                style={{
                  marginTop: '20px',
                  marginBottom: '20px',
                  padding: '18px',
                  borderRadius: '12px',
                  border: '1px solid rgba(23, 60, 48, 0.18)',
                  background: '#FAF6ED',
                }}
              >
                <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#173C30' }}>
                  UPI Payment &amp; WhatsApp Settings
                </h3>
                <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#5c5346' }}>
                  Every customer bill automatically generates a dynamic UPI QR code using this UPI ID
                  and that bill&apos;s exact final amount.
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '14px',
                    alignItems: 'start',
                  }}
                >
                  <form
                    onSubmit={e => {
                      e.preventDefault()
                      try {
                        saveSettings({
                          upiId: upiIdInput,
                          upiPayeeName: upiPayeeInput,
                          whatsappNumber: whatsappInput,
                          autoApproveOrders: autoApproveInput,
                          gstEnabled: gstEnabledInput,
                          gstRatePercent: Number(gstRateInput) || 0,
                          requireSignedQr: requireSignedQrInput,
                          includeAmountInUpiQr: includeAmountInUpiQrInput,
                        })
                        toast.success('UPI & WhatsApp settings saved')
                      } catch (error) {
                        toast.error(
                          error instanceof Error ? error.message : 'Unable to save settings'
                        )
                      }
                    }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                  >
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                      <span>Merchant UPI ID</span>
                      <input
                        type="text"
                        value={upiIdInput}
                        onChange={e => setUpiIdInput(e.target.value)}
                        placeholder="e.g. dhrutiscafe@okicici"
                        required
                        style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: '1px solid rgba(23, 60, 48, 0.25)',
                          background: '#fff',
                          fontSize: '14px',
                        }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                      <span>Payee Display Name</span>
                      <input
                        type="text"
                        value={upiPayeeInput}
                        onChange={e => setUpiPayeeInput(e.target.value)}
                        placeholder="Dhruti's Cafe & Fine Dine"
                        required
                        style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: '1px solid rgba(23, 60, 48, 0.25)',
                          background: '#fff',
                          fontSize: '14px',
                        }}
                      />
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px', fontWeight: 600 }}>
                      <span>Owner WhatsApp Number</span>
                      <input
                        type="tel"
                        value={whatsappInput}
                        onChange={e => setWhatsappInput(e.target.value)}
                        placeholder="e.g. 918088433614"
                        required
                        style={{
                          padding: '9px 12px',
                          borderRadius: '8px',
                          border: '1px solid rgba(23, 60, 48, 0.25)',
                          background: '#fff',
                          fontSize: '14px',
                        }}
                      />
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={autoApproveInput}
                        onChange={e => setAutoApproveInput(e.target.checked)}
                      />
                      <span>Auto-Approve Orders (send directly to Kitchen Display)</span>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={gstEnabledInput}
                        onChange={e => setGstEnabledInput(e.target.checked)}
                      />
                      <span>Enable GST on Bills</span>
                      {gstEnabledInput && (
                        <input
                          type="number"
                          min="0"
                          max="28"
                          step="0.5"
                          value={gstRateInput}
                          onChange={e => setGstRateInput(e.target.value)}
                          aria-label="GST percentage"
                          style={{
                            width: '64px',
                            padding: '4px 6px',
                            borderRadius: '6px',
                            border: '1px solid rgba(23, 60, 48, 0.25)',
                            fontSize: '13px',
                          }}
                        />
                      )}
                      {gstEnabledInput && <span>%</span>}
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={requireSignedQrInput}
                        onChange={e => setRequireSignedQrInput(e.target.checked)}
                      />
                      <span>Require HMAC-Signed Table QRs (Anti-Tamper)</span>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={includeAmountInUpiQrInput}
                        onChange={e => setIncludeAmountInUpiQrInput(e.target.checked)}
                      />
                      <span>Pre-fill Amount in UPI QR (Merchant UPI only)</span>
                    </label>

                    <button type="submit" className="btn-primary" style={{ alignSelf: 'flex-start' }}>
                      Save UPI &amp; WhatsApp Settings
                    </button>
                  </form>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '14px',
                      borderRadius: '10px',
                      background: '#fff',
                      border: '1px solid rgba(23, 60, 48, 0.14)',
                      textAlign: 'center',
                    }}
                  >
                    <QRCodeSVG
                      value={buildUpiPaymentUri({
                        upiId: upiIdInput.trim() || settings.upiId,
                        payeeName: upiPayeeInput.trim() || settings.upiPayeeName,
                        amountPaise: 10000,
                        note: 'Sample Bill ₹100',
                      })}
                      size={128}
                      level="M"
                    />
                    <strong style={{ marginTop: '8px', fontSize: '12.5px', color: '#173C30' }}>
                      Live UPI Preview (₹100.00)
                    </strong>
                    <small style={{ fontSize: '11.5px', color: '#625849' }}>
                      {upiIdInput.trim() || settings.upiId}
                    </small>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn-danger-outline"
                onClick={() => {
                  resetAllDemoOrders()
                  toast.success('Local demo orders cleared')
                }}
              >
                <RefreshCw size={14} /> Reset Local Demo Orders
              </button>
            </div>
          )}
        </div>
      </div>

      <OrderReviewDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onSaveEdits={handleSaveEdits}
        onApprove={handleApprove}
        onReject={handleReject}
        onMarkServed={id => {
          transitionOrderStatus(id, 'served', session.displayName, 'Marked served by owner.')
          toast.success('Order marked served')
        }}
        onMarkCompleted={id => {
          transitionOrderStatus(id, 'completed', session.displayName, 'Order completed.')
          toast.success('Order completed')
        }}
        onSendWhatsAppBill={id => {
          markBillSent(id, session.displayName)
          toast.success('Bill marked as sent on WhatsApp')
        }}
        onVerifyPayment={(id, method) => {
          verifyOrderPayment(id, session.displayName, method)
          toast.success(
            `${method === 'cash' ? 'Cash (Counter)' : 'UPI'} payment verified & order completed`
          )
        }}
        onOpenBill={order => setBillOrder(order)}
      />

      <PrintableBillModal order={billOrder} onClose={() => setBillOrder(null)} />
      <MenuEditModal
        item={editingDish}
        categories={categories}
        onClose={() => setEditingDish(null)}
        onSave={handleSaveMenuItem}
      />
    </div>
  )
}
