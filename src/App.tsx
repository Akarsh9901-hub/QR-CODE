import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useDemoAuth } from './hooks/useDemoAuth'
import { fetchCloudState, subscribeCloudState } from './lib/cloudSync'
import { isSupabaseConfigured } from './lib/supabase'
import type { Order, RestaurantTable } from './types/ordering'
import type { RestaurantPaymentSettings } from './services/settingsService'
import { ORDER_SYNC_CHANNEL, useOrderStore } from './store/orderStore'
import { MENU_SYNC_CHANNEL, useMenuStore } from './store/menuStore'
import { TABLE_SYNC_CHANNEL, useTableStore } from './store/tableStore'
import { SETTINGS_SYNC_CHANNEL, useSettingsStore } from './store/settingsStore'
import CustomerMenuPage from './pages/customer/CustomerMenuPage'
import InvoicePage from './pages/customer/InvoicePage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import KitchenDisplayPage from './pages/kitchen/KitchenDisplayPage'

function AdminRoute() {
  const { session, signInDemo, signOutDemo } = useDemoAuth()
  if (!session) {
    return <AdminLoginPage onLogin={signInDemo} />
  }
  return <AdminDashboardPage session={session} onSignOut={signOutDemo} />
}

export default function App() {
  const refreshOrders = useOrderStore(state => state.refreshOrders)
  const hydrateOrdersFromCloud = useOrderStore(state => state.hydrateFromCloud)
  const refreshMenu = useMenuStore(state => state.refreshMenu)
  const refreshTables = useTableStore(state => state.refreshTables)
  const hydrateTablesFromCloud = useTableStore(state => state.hydrateFromCloud)
  const refreshSettings = useSettingsStore(state => state.refreshSettings)
  const hydrateSettingsFromCloud = useSettingsStore(state => state.hydrateFromCloud)

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'dhrutis_orders_v1' || event.key === null) {
        refreshOrders()
      }
      if (
        event.key === 'dhrutis_menu_overrides_v1' ||
        event.key === 'dhrutis_menu_availability_v1' ||
        event.key === null
      ) {
        refreshMenu()
      }
      if (
        event.key === 'dhrutis_tables_v1' ||
        event.key === 'dhrutis_qr_config_v1' ||
        event.key === null
      ) {
        refreshTables()
      }
      if (event.key === 'dhrutis_restaurant_settings_v1' || event.key === null) {
        refreshSettings()
      }
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshOrders()
        refreshMenu()
        refreshTables()
        refreshSettings()
      }
    }

    let orderChannel: BroadcastChannel | null = null
    let menuChannel: BroadcastChannel | null = null
    let tableChannel: BroadcastChannel | null = null
    let settingsChannel: BroadcastChannel | null = null
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        orderChannel = new BroadcastChannel(ORDER_SYNC_CHANNEL)
        orderChannel.onmessage = () => refreshOrders()
        menuChannel = new BroadcastChannel(MENU_SYNC_CHANNEL)
        menuChannel.onmessage = () => refreshMenu()
        tableChannel = new BroadcastChannel(TABLE_SYNC_CHANNEL)
        tableChannel.onmessage = () => refreshTables()
        settingsChannel = new BroadcastChannel(SETTINGS_SYNC_CHANNEL)
        settingsChannel.onmessage = () => refreshSettings()
      }
    } catch {
      orderChannel = null
      menuChannel = null
      tableChannel = null
      settingsChannel = null
    }

    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    let unsubscribeCloud = () => {}
    if (isSupabaseConfigured) {
      void fetchCloudState<Order[]>('orders').then(data => {
        if (data) hydrateOrdersFromCloud(data)
      })
      void fetchCloudState<RestaurantTable[]>('tables').then(data => {
        if (data) hydrateTablesFromCloud(data)
      })
      void fetchCloudState<RestaurantPaymentSettings>('settings').then(data => {
        if (data) hydrateSettingsFromCloud(data)
      })

      unsubscribeCloud = subscribeCloudState((key, payload) => {
        if (key === 'orders') hydrateOrdersFromCloud(payload as Order[])
        if (key === 'tables') hydrateTablesFromCloud(payload as RestaurantTable[])
        if (key === 'settings') hydrateSettingsFromCloud(payload as RestaurantPaymentSettings)
      })
    }

    return () => {
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
      orderChannel?.close()
      menuChannel?.close()
      tableChannel?.close()
      settingsChannel?.close()
      unsubscribeCloud()
    }
  }, [
    refreshOrders,
    refreshMenu,
    refreshTables,
    refreshSettings,
    hydrateOrdersFromCloud,
    hydrateTablesFromCloud,
    hydrateSettingsFromCloud,
  ])

  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#173c2b',
            color: '#fffefa',
            fontSize: '13px',
          },
        }}
      />
      <Routes>
        <Route path="/" element={<CustomerMenuPage />} />
        <Route path="/bill/:orderId" element={<InvoicePage />} />
        <Route path="/admin" element={<AdminRoute />} />
        <Route path="/kitchen" element={<KitchenDisplayPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

