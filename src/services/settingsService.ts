import { restaurantConfig } from '../config/restaurant'

const SETTINGS_STORAGE_KEY = 'dhrutis_restaurant_settings_v1'

export type RestaurantPaymentSettings = {
  upiId: string
  upiPayeeName: string
  whatsappNumber: string
  autoApproveOrders?: boolean
  gstEnabled?: boolean
  gstRatePercent?: number
  requireSignedQr?: boolean
  includeAmountInUpiQr?: boolean
  updatedAt?: string
}

const DEFAULT_SETTINGS: RestaurantPaymentSettings = {
  upiId: restaurantConfig.upiId || 'dhrutiscafe@upi',
  upiPayeeName: restaurantConfig.upiPayeeName || restaurantConfig.name,
  whatsappNumber: restaurantConfig.whatsappNumber || '918088433614',
  autoApproveOrders: false,
  gstEnabled: false,
  gstRatePercent: 5,
  requireSignedQr: false,
  includeAmountInUpiQr: false,
}

export function normalizeWhatsappNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`
  }
  return digits
}

export function buildUpiPaymentUri(params: {
  upiId: string
  payeeName: string
  amountPaise: number
  note: string
  includeAmount?: boolean
}): string {
  const amountRupees = (Math.max(0, params.amountPaise) / 100).toFixed(2)
  const amountPart = params.includeAmount ? `&am=${amountRupees}` : ''
  return `upi://pay?pa=${encodeURIComponent(params.upiId)}&pn=${encodeURIComponent(
    params.payeeName
  )}${amountPart}&cu=INR&tn=${encodeURIComponent(params.note)}`
}

export const settingsService = {
  getSettings(): RestaurantPaymentSettings {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (!raw) return { ...DEFAULT_SETTINGS }
      const parsed = JSON.parse(raw) as Partial<RestaurantPaymentSettings>
      return {
        upiId:
          typeof parsed.upiId === 'string' && parsed.upiId.trim()
            ? parsed.upiId.trim()
            : DEFAULT_SETTINGS.upiId,
        upiPayeeName:
          typeof parsed.upiPayeeName === 'string' && parsed.upiPayeeName.trim()
            ? parsed.upiPayeeName.trim()
            : DEFAULT_SETTINGS.upiPayeeName,
        whatsappNumber:
          typeof parsed.whatsappNumber === 'string' && parsed.whatsappNumber.trim()
            ? parsed.whatsappNumber.trim()
            : DEFAULT_SETTINGS.whatsappNumber,
        autoApproveOrders: Boolean(parsed.autoApproveOrders),
        gstEnabled: Boolean(parsed.gstEnabled),
        gstRatePercent:
          typeof parsed.gstRatePercent === 'number' && parsed.gstRatePercent >= 0
            ? parsed.gstRatePercent
            : 5,
        requireSignedQr: Boolean(parsed.requireSignedQr),
        includeAmountInUpiQr: Boolean(parsed.includeAmountInUpiQr),
        updatedAt: parsed.updatedAt,
      }
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  },

  saveSettings(input: {
    upiId: string
    upiPayeeName: string
    whatsappNumber: string
    autoApproveOrders?: boolean
    gstEnabled?: boolean
    gstRatePercent?: number
    requireSignedQr?: boolean
    includeAmountInUpiQr?: boolean
  }): RestaurantPaymentSettings {
    const upiId = input.upiId.trim()
    if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId)) {
      throw new Error('Please enter a valid UPI ID (e.g. yourname@okicici or 9876543210@ybl).')
    }

    const upiPayeeName = input.upiPayeeName.trim() || restaurantConfig.name
    const whatsappNumber = normalizeWhatsappNumber(input.whatsappNumber)
    if (!/^91[6-9]\d{9}$/.test(whatsappNumber) && !/^\d{10,15}$/.test(whatsappNumber)) {
      throw new Error('Please enter a valid WhatsApp mobile number (10 digits or with country code).')
    }

    const existing = settingsService.getSettings()
    const next: RestaurantPaymentSettings = {
      upiId,
      upiPayeeName,
      whatsappNumber,
      autoApproveOrders:
        typeof input.autoApproveOrders === 'boolean'
          ? input.autoApproveOrders
          : Boolean(existing.autoApproveOrders),
      gstEnabled:
        typeof input.gstEnabled === 'boolean'
          ? input.gstEnabled
          : Boolean(existing.gstEnabled),
      gstRatePercent:
        typeof input.gstRatePercent === 'number' && Number.isFinite(input.gstRatePercent)
          ? Math.min(28, Math.max(0, input.gstRatePercent))
          : existing.gstRatePercent ?? 5,
      requireSignedQr:
        typeof input.requireSignedQr === 'boolean'
          ? input.requireSignedQr
          : Boolean(existing.requireSignedQr),
      includeAmountInUpiQr:
        typeof input.includeAmountInUpiQr === 'boolean'
          ? input.includeAmountInUpiQr
          : Boolean(existing.includeAmountInUpiQr),
      updatedAt: new Date().toISOString(),
    }

    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      throw new Error('Unable to save settings to browser localStorage.')
    }

    return next
  },
}
