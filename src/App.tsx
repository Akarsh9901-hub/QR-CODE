import { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useStaffAuth } from './hooks/useStaffAuth'
import { fetchCloudState, subscribeCloudState } from './lib/cloudSync'
import { isSupabaseConfigured } from './lib/supabase'
import type { Order, RestaurantTable } from './types/ordering'
import type { RestaurantPaymentSettings } from './services/settingsService'
import type { ServiceRequest } from './services/serviceRequestService'
import { ORDER_SYNC_CHANNEL, useOrderStore } from './store/orderStore'
import { MENU_SYNC_CHANNEL, useMenuStore } from './store/menuStore'
import { TABLE_SYNC_CHANNEL, useTableStore } from './store/tableStore'
import { SETTINGS_SYNC_CHANNEL, useSettingsStore } from './store/settingsStore'
import {
  SERVICE_REQUEST_SYNC_CHANNEL,
  useServiceRequestStore,
} from './store/serviceRequestStore'
import CustomerMenuPage from './pages/customer/CustomerMenuPage'
import InvoicePage from './pages/customer/InvoicePage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import KitchenDisplayPage from './pages/kitchen/KitchenDisplayPage'

function AdminRoute() {
  const { session, loading, signInDemo, signInWithPassword, signOut } = useStaffAuth()
  if (loading) {
    return (
      <div className="demo-login-page">
        <div className="demo-login-card" style={{ textAlign: 'center' }}>
          <p>Checking staff session…</p>
        </div>
      </div>
    )
  }
  if (!session) {
    return (
      <AdminLoginPage
        title="Owner Dashboard"
        subtitle="Sign in to manage orders, approvals, menu & billing."
        onDemoLogin={signInDemo}
        onCloudLogin={signInWithPassword}
      />
    )
  }
  if (session.role === 'kitchen') {
    return <Navigate to="/kitchen" replace />
  }
  return <AdminDashboardPage session={session} onSignOut={() => void signOut()} />
}

function KitchenRoute() {
  const { session, loading, signInDemo, signInWithPassword } = useStaffAuth()
  if (isSupabaseConfigured) {
    if (loading) {
      return (
        <div className="demo-login-page">
          <div className="demo-login-card" style={{ textAlign: 'center' }}>
            <p>Checking kitchen session…</p>
          </div>
        </div>
      )
    }
    if (!session) {
      return (
        <AdminLoginPage
          title="Kitchen Display"
          subtitle="Sign in with your Kitchen or Owner account to view incoming orders."
          onDemoLogin={signInDemo}
          onCloudLogin={signInWithPassword}
        />
      )
    }
  }
  return <KitchenDisplayPage />
}

export default function App() {
  const refreshOrders = useOrderStore(state => state.refreshOrders)
  const hydrateOrdersFromCloud = useOrderStore(state => state.hydrateFromCloud)
  const refreshMenu = useMenuStore(state => state.refreshMenu)
  const refreshTables = useTableStore(state => state.refreshTables)
  const hydrateTablesFromCloud = useTableStore(state => state.hydrateFromCloud)
  const refreshSettings = useSettingsStore(state => state.refreshSettings)
  const hydrateSettingsFromCloud = useSettingsStore(state => state.hydrateFromCloud)
  const refreshServiceRequests = useServiceRequestStore(state => state.refreshRequests)
  const hydrateServiceRequestsFromCloud = useServiceRequestStore(
    state => state.hydrateFromCloud
  )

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
      if (event.key === 'dhrutis_service_requests_v1' || event.key === null) {
        refreshServiceRequests()
      }
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshOrders()
        refreshMenu()
        refreshTables()
        refreshSettings()
        refreshServiceRequests()
      }
    }

    let orderChannel: BroadcastChannel | null = null
    let menuChannel: BroadcastChannel | null = null
    let tableChannel: BroadcastChannel | null = null
    let settingsChannel: BroadcastChannel | null = null
    let serviceRequestChannel: BroadcastChannel | null = null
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
        serviceRequestChannel = new BroadcastChannel(SERVICE_REQUEST_SYNC_CHANNEL)
        serviceRequestChannel.onmessage = () => refreshServiceRequests()
      }
    } catch {
      orderChannel = null
      menuChannel = null
      tableChannel = null
      settingsChannel = null
      serviceRequestChannel = null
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
      void fetchCloudState<ServiceRequest[]>('service_requests').then(data => {
        if (data) hydrateServiceRequestsFromCloud(data)
      })

      unsubscribeCloud = subscribeCloudState((key, payload) => {
        if (key === 'orders') hydrateOrdersFromCloud(payload as Order[])
        if (key === 'tables') hydrateTablesFromCloud(payload as RestaurantTable[])
        if (key === 'settings') hydrateSettingsFromCloud(payload as RestaurantPaymentSettings)
        if (key === 'service_requests') {
          hydrateServiceRequestsFromCloud(payload as ServiceRequest[])
        }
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
      serviceRequestChannel?.close()
      unsubscribeCloud()
    }
  }, [
    refreshOrders,
    refreshMenu,
    refreshTables,
    refreshSettings,
    refreshServiceRequests,
    hydrateOrdersFromCloud,
    hydrateTablesFromCloud,
    hydrateSettingsFromCloud,
    hydrateServiceRequestsFromCloud,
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
        <Route path="/kitchen" element={<KitchenRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

