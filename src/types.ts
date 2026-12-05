export type MenuCategory = {
  id: string
  name: string
  description?: string
}

export type MenuItem = {
  id: string
  name: string
  category: string
  price: number
  description?: string
  image?: string
  isVeg: boolean
  featured?: boolean
  needsPriceReview?: boolean
  spiceLevel?: 'mild' | 'medium' | 'spicy'
  prepTimeMinutes?: number
  available?: boolean
  isAvailable?: boolean
  updatedAt?: string
}

export type CartLine = {
  item: MenuItem
  quantity: number
  instructions?: string
}

/**
 * Multi-restaurant SaaS & future backend configuration shape.
 * Allows plugging in per-tenant branding, GST rates, KDS/waiter endpoints, etc.
 */
export type RestaurantConfig = {
  id: string
  name: string
  shortName: string
  tagline: string
  eyebrow: string
  address: string
  city: string
  phones: string[]
  whatsappNumber?: string
  prepTimeNote: string
  currencySymbol: string
  gstEnabled: boolean
  gstRatePercent?: number
  upiId?: string
  upiPayeeName?: string
  googleReviewUrl?: string
}
