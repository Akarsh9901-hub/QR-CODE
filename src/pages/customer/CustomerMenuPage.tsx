import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUp, Clock3, MessageCircle, Phone, Sparkles, Star } from 'lucide-react'
import toast from 'react-hot-toast'
import { restaurantConfig } from '../../config/restaurant'
import { getItemDescription } from '../../data/menuDescriptions'
import { formatPaise } from '../../lib/money'
import { useMenuStore } from '../../store/menuStore'
import { useTableStore } from '../../store/tableStore'
import {
  selectCartCount,
  selectCartSubtotalPaise,
  useCartStore,
} from '../../store/cartStore'
import { useOrderStore } from '../../store/orderStore'
import { useTableParam } from '../../hooks/useTableParam'
import type { MenuItem } from '../../types'
import Header from '../../components/Header'
import CategoryNav from '../../components/CategoryNav'
import MenuCard, { type MenuCardVariant } from '../../components/MenuCard'
import Footer from '../../components/Footer'
import CartDrawer from '../../components/customer/CartDrawer'
import OrderTrackerBanner from '../../components/customer/OrderTrackerBanner'
import DishDetailModal from '../../components/customer/DishDetailModal'

const CATEGORY_VARIANT: Record<string, MenuCardVariant> = {
  beverages: 'editorial-horizontal',
  breakfast: 'minimal-ivory',
  dosa: 'photographic',
  chats: 'minimal-ivory',
  soda: 'editorial-horizontal',
  juices: 'minimal-ivory',
  milkshakes: 'photographic',
  'ice-cream': 'photographic',
  chinese: 'photographic',
  tandoori: 'photographic',
  soups: 'editorial-horizontal',
  papad: 'editorial-horizontal',
  dal: 'editorial-horizontal',
  gravies: 'minimal-ivory',
  breads: 'minimal-ivory',
  biryani: 'photographic',
  rice: 'minimal-ivory',
}

export default function CustomerMenuPage() {
  const tableNumber = useTableParam()
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')
  const [popularOnly, setPopularOnly] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedDishId, setSelectedDishId] = useState<string | null>(null)
  const [showBackToTop, setShowBackToTop] = useState(false)

  const categories = useMenuStore(state => state.categories)
  const menuItems = useMenuStore(state => state.items)
  const tables = useTableStore(state => state.tables)

  const tableValidation = useMemo(() => {
    if (!tableNumber) {
      return { status: 'walkin' as const, table: null, displayCode: null }
    }
    const rawUpper = tableNumber.trim().toUpperCase()
    const padded = /^\d$/.test(rawUpper) ? `0${rawUpper}` : rawUpper
    const matched = tables.find(
      t => t.code.toUpperCase() === rawUpper || t.code.toUpperCase() === padded
    )
    if (!matched) {
      return { status: 'invalid' as const, table: null, displayCode: tableNumber }
    }
    if (!matched.active) {
      return { status: 'inactive' as const, table: matched, displayCode: matched.code }
    }
    return { status: 'valid' as const, table: matched, displayCode: matched.code }
  }, [tableNumber, tables])

  const effectiveTableNumber =
    tableValidation.status === 'valid' ? tableValidation.displayCode : null

  const selectedDish = useMemo(
    () => menuItems.find(item => item.id === selectedDishId) || null,
    [menuItems, selectedDishId]
  )

  const featuredSignatureItems = useMemo(
    () => menuItems.filter(item => item.featured),
    [menuItems]
  )

  const {
    lines,
    initForTable,
    addItem,
    decrementItem,
    removeItem,
    updateInstructions,
    syncCartPrices,
    clearCart,
  } = useCartStore()

  const {
    orders,
    activeCustomerOrderId,
    setActiveCustomerOrderId,
    submitCustomerOrder,
  } = useOrderStore()

  useEffect(() => {
    initForTable(effectiveTableNumber)
  }, [effectiveTableNumber, initForTable])

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 380)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const cartCount = selectCartCount(lines)
  const subtotalPaise = selectCartSubtotalPaise(lines)

  const activeOrder = useMemo(
    () => orders.find(order => order.id === activeCustomerOrderId) || null,
    [orders, activeCustomerOrderId]
  )

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const item of menuItems) {
      counts[item.category] = (counts[item.category] || 0) + 1
    }
    return counts
  }, [menuItems])

  const categoryNameById = useMemo(
    () => new Map(categories.map(cat => [cat.id, cat.name.toLowerCase()])),
    [categories]
  )

  const visibleItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    return menuItems.filter(item => {
      const categoryMatch = activeCategory === 'all' || item.category === activeCategory
      const popularMatch = !popularOnly || Boolean(item.featured)
      if (!categoryMatch || !popularMatch) return false
      if (!query) return true

      const desc = getItemDescription(item).toLowerCase()
      const catName = categoryNameById.get(item.category) || ''
      return (
        item.name.toLowerCase().includes(query) ||
        desc.includes(query) ||
        catName.includes(query)
      )
    })
  }, [menuItems, activeCategory, popularOnly, search, categoryNameById])

  const discoveryCategories = useMemo(
    () =>
      categories
        .filter(c => c.id !== 'all')
        .map(cat => ({
          category: cat,
          items: menuItems.filter(item => item.category === cat.id),
        }))
        .filter(group => group.items.length > 0),
    [categories, menuItems]
  )

  const activeCategoryObj = categories.find(c => c.id === activeCategory)
  const isAllDiscoveryMode =
    activeCategory === 'all' && search.trim() === '' && !popularOnly
  const isEmptyCategory =
    activeCategory !== 'all' &&
    (countsByCategory[activeCategory] || 0) === 0 &&
    search.trim() === '' &&
    !popularOnly

  const quantityFor = (id: string) =>
    lines.find(line => line.item.id === id)?.quantity || 0

  const handleSafeAdd = (item: MenuItem) => {
    try {
      addItem(item)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Item is unavailable')
    }
  }

  const handleAddWithDetails = (item: MenuItem, qty: number, instructions?: string) => {
    try {
      for (let i = 0; i < qty; i += 1) {
        addItem(item)
      }
      if (instructions && instructions.trim()) {
        updateInstructions(item.id, instructions.trim())
      }
      toast.success(`Added ${qty} × ${item.name}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Item is unavailable')
    }
  }

  const handleSubmitOrder = (customerName?: string, orderNotes?: string) => {
    if (tableValidation.status === 'invalid' || tableValidation.status === 'inactive') {
      toast.error('Please scan an active table QR code or contact staff to place an order.')
      return
    }
    try {
      const created = submitCustomerOrder({
        tableId: tableValidation.table?.id ?? null,
        tableNumber: effectiveTableNumber,
        lines,
        customerName,
        orderNotes,
      })
      clearCart()
      setCartOpen(false)
      toast.success(`Order ${created.orderReference} sent for approval!`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to place order')
    }
  }

  const whatsappUrl = restaurantConfig.whatsappNumber
    ? `https://wa.me/${restaurantConfig.whatsappNumber}?text=${encodeURIComponent(
        `Hello ${restaurantConfig.name}${tableNumber ? ` (Table ${tableNumber})` : ''}, I would like to enquire about the menu.`
      )}`
    : null

  return (
    <div className="app-shell">
      <Header
        tableNumber={effectiveTableNumber}
        cartCount={cartCount}
        onCartClick={() => setCartOpen(true)}
        search={search}
        onSearchChange={setSearch}
      />

      {(tableValidation.status === 'invalid' || tableValidation.status === 'inactive') && (
        <div className="tracker-band">
          <div className="table-error-banner" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="table-error-body">
              <strong>
                {tableValidation.status === 'inactive'
                  ? `Table ${tableValidation.displayCode} is currently inactive`
                  : `Table "${tableValidation.displayCode}" is not recognized`}
              </strong>
              <p>
                Please scan an active QR code at your table or contact our staff for assistance.
              </p>
              <div className="table-error-actions">
                {restaurantConfig.phones[0] && (
                  <a href={`tel:${restaurantConfig.phones[0].replace(/\s+/g, '')}`}>
                    <Phone size={13} /> Call Staff ({restaurantConfig.phones[0]})
                  </a>
                )}
                {whatsappUrl && (
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={13} /> WhatsApp Staff
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeOrder && (
        <div className="tracker-band">
          <OrderTrackerBanner
            order={activeOrder}
            onDismiss={() => setActiveCustomerOrderId(null)}
          />
        </div>
      )}

      {featuredSignatureItems.length > 0 && isAllDiscoveryMode && (
        <section id="signature-picks" className="signature-band" aria-label="Signature dishes">
          <div className="band-inner">
            <div className="band-heading-center">
              <span className="eyebrow">CHEF&apos;S RECOMMENDATIONS</span>
              <h2>A Taste Worth Remembering</h2>
              <p>Restaurant-approved house favourites prepared fresh in Lingasugur.</p>
            </div>

            <div className="signature-grid">
              {featuredSignatureItems.map(item => (
                <MenuCard
                  key={item.id}
                  item={item}
                  variant="dark-cinematic"
                  quantity={quantityFor(item.id)}
                  onAdd={() => handleSafeAdd(item)}
                  onIncrement={() => handleSafeAdd(item)}
                  onDecrement={() => decrementItem(item.id)}
                  onSelectItem={dish => setSelectedDishId(dish.id)}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <main id="explore-menu" className="menu-discovery-root">
        <div className="menu-header-band">
          <div className="band-inner">
            <div className="welcome-row">
              <div>
                <span className="eyebrow">CULINARY COLLECTION</span>
                <h2>Explore Our Menu</h2>
              </div>
              <span className="menu-count">{menuItems.length} dishes</span>
            </div>

            <CategoryNav
              categories={categories}
              activeCategory={activeCategory}
              countsByCategory={countsByCategory}
              totalCount={menuItems.length}
              onSelect={setActiveCategory}
            />

            <div className="section-heading">
              <div>
                <h2>{activeCategoryObj?.name || 'All Items'}</h2>
                <p>
                  {visibleItems.length}{' '}
                  {visibleItems.length === 1 ? 'curated dish' : 'curated dishes'}
                </p>
              </div>
              <div className="section-filters">
                <button
                  type="button"
                  className={`filter-pill ${popularOnly ? 'active' : ''}`}
                  onClick={() => setPopularOnly(prev => !prev)}
                  aria-pressed={popularOnly}
                >
                  <Sparkles size={12} aria-hidden="true" />
                  <span>Signatures</span>
                </button>
                <span className="veg-legend">
                  <i aria-hidden="true">
                    <span />
                  </i>{' '}
                  Pure Veg
                </span>
              </div>
            </div>
          </div>
        </div>

        {isAllDiscoveryMode ? (
          discoveryCategories.map(({ category, items }, index) => {
            const isSelectiveIvory = index % 4 === 2
            const variant = CATEGORY_VARIANT[category.id] || 'photographic'
            return (
              <section
                key={category.id}
                className={
                  isSelectiveIvory
                    ? 'discovery-band discovery-band--ivory'
                    : index % 2 === 0
                      ? 'discovery-band discovery-band--dark'
                      : 'discovery-band discovery-band--deep'
                }
                aria-label={category.name}
              >
                <div className="band-inner">
                  <div className="discovery-section-head">
                    <div>
                      <span className="eyebrow">CATEGORY</span>
                      <h3>{category.name}</h3>
                    </div>
                    <span className="discovery-count">{items.length} items</span>
                  </div>

                  <div className={`menu-grid menu-grid--${variant}`}>
                    {items.map(item => (
                      <MenuCard
                        key={item.id}
                        item={item}
                        variant={variant}
                        quantity={quantityFor(item.id)}
                        onAdd={() => handleSafeAdd(item)}
                        onIncrement={() => handleSafeAdd(item)}
                        onDecrement={() => decrementItem(item.id)}
                        onSelectItem={dish => setSelectedDishId(dish.id)}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )
          })
        ) : (
          <section className="discovery-band discovery-band--dark">
            <div className="band-inner">
              {visibleItems.length > 0 ? (
                <div
                  className={`menu-grid menu-grid--${
                    CATEGORY_VARIANT[activeCategory] || 'minimal-ivory'
                  }`}
                >
                  {visibleItems.map(item => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      variant={CATEGORY_VARIANT[item.category] || 'minimal-ivory'}
                      quantity={quantityFor(item.id)}
                      onAdd={() => handleSafeAdd(item)}
                      onIncrement={() => handleSafeAdd(item)}
                      onDecrement={() => decrementItem(item.id)}
                      onSelectItem={dish => setSelectedDishId(dish.id)}
                    />
                  ))}
                </div>
              ) : isEmptyCategory ? (
                <div className="no-results">
                  <h3>{activeCategoryObj?.name} coming soon</h3>
                  <p>
                    This section is currently being updated. Please ask your server for
                    today&apos;s availability.
                  </p>
                  <button
                    type="button"
                    className="reset-filters-button"
                    onClick={() => setActiveCategory('all')}
                  >
                    View all dishes
                  </button>
                </div>
              ) : (
                <div className="no-results">
                  <h3>No dishes found</h3>
                  <p>Try another keyword, clear your filters, or browse all categories.</p>
                  <button
                    type="button"
                    className="reset-filters-button"
                    onClick={() => {
                      setSearch('')
                      setPopularOnly(false)
                      setActiveCategory('all')
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <section id="visit-us" className="info-band" aria-label="Dining information">
        <div className="band-inner info-strip">
          <div>
            <Clock3 size={20} aria-hidden="true" />
            <span>
              <b>Freshly prepared</b>
              <small>{restaurantConfig.prepTimeNote}</small>
            </span>
          </div>
          <div>
            <Star size={20} aria-hidden="true" />
            <span>
              <b>Find us in Lingasugur</b>
              <small>{restaurantConfig.address}</small>
            </span>
          </div>
        </div>
      </section>

      <Footer />

      <div className="staff-portal-links">
        <Link to="/admin">Owner Dashboard (Demo)</Link>
        <span>·</span>
        <Link to="/kitchen">Kitchen Display</Link>
      </div>

      <div className="floating-utilities">
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="whatsapp-fab"
            aria-label="WhatsApp Enquiry"
            title="WhatsApp Enquiry"
          >
            <MessageCircle size={18} aria-hidden="true" />
            <span>Enquire</span>
          </a>
        )}
        {showBackToTop && (
          <button
            type="button"
            className="back-to-top-fab"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            title="Back to top"
          >
            <ArrowUp size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {cartCount > 0 && (
        <button
          type="button"
          className="floating-cart"
          onClick={() => setCartOpen(true)}
          aria-label={`View cart, ${cartCount} items, subtotal ${formatPaise(subtotalPaise)}`}
        >
          <span>View cart</span>
          <b>{cartCount}</b>
          <span className="floating-cart-total">{formatPaise(subtotalPaise)}</span>
        </button>
      )}

      <DishDetailModal
        item={selectedDish}
        currentQuantity={selectedDish ? quantityFor(selectedDish.id) : 0}
        onClose={() => setSelectedDishId(null)}
        onAddWithDetails={handleAddWithDetails}
      />

      <CartDrawer
        open={cartOpen}
        lines={lines}
        latestMenuItems={menuItems}
        tableNumber={effectiveTableNumber}
        subtotalPaise={subtotalPaise}
        onClose={() => setCartOpen(false)}
        onIncrement={id => {
          const found = menuItems.find(item => item.id === id)
          if (found) handleSafeAdd(found)
        }}
        onDecrement={decrementItem}
        onRemove={removeItem}
        onUpdateInstructions={updateInstructions}
        onConfirmPriceUpdates={() => {
          syncCartPrices(menuItems)
          toast.success('Cart updated with latest menu prices')
        }}
        onClearCart={clearCart}
        onSubmitOrder={handleSubmitOrder}
      />
    </div>
  )
}
