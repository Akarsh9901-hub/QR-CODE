import { create } from 'zustand'
import { settingsService, type RestaurantPaymentSettings } from '../services/settingsService'

export const SETTINGS_SYNC_CHANNEL = 'dhrutis_settings_sync_v1'

function broadcastSettingsChange(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(SETTINGS_SYNC_CHANNEL)
      channel.postMessage({ type: 'settings_updated', timestamp: Date.now() })
      channel.close()
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

type SettingsState = {
  settings: RestaurantPaymentSettings
  refreshSettings: () => void
  saveSettings: (input: {
    upiId: string
    upiPayeeName: string
    whatsappNumber: string
  }) => RestaurantPaymentSettings
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: settingsService.getSettings(),

  refreshSettings: () => {
    set({ settings: settingsService.getSettings() })
  },

  saveSettings: input => {
    const saved = settingsService.saveSettings(input)
    set({ settings: saved })
    broadcastSettingsChange()
    return saved
  },
}))
