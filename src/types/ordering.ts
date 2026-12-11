export type OrderStatus =
  | 'pending_approval'
  | 'approved'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'rejected'
  | 'cancelled'

export type OrderStatusHistoryEntry = {
  id: string
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedAt: string
  changedBy: string
  note?: string
}

export type OrderLineItem = {
  id: string
  menuItemId: string
  name: string
  unitPricePaise: number
  quantity: number
  lineTotalPaise: number
  instructions?: string
  isVeg: boolean
}

export type OrderBillSummary = {
  subtotalPaise: number
  discountPaise: number
  taxPaise: number
  totalPaise: number
  gstRateBps: number
}

export type GuestLocation = {
  lat: number
  lng: number
  accuracyMeters?: number
  distanceMeters?: number
  verifiedAt: string
}

export type GuestCheckIn = {
  tableId: string
  tableNumber: string
  name: string
  phone: string
  location?: GuestLocation
  checkedInAt: string
}

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'verified'
export type PaymentMethod = 'upi' | 'cash' | 'card'

export type Order = {
  id: string
  orderReference: string
  viewToken?: string
  restaurantId: string
  tableId?: string | null
  tableNumber: string | null
  customerName?: string
  customerPhone?: string
  guestLocation?: GuestLocation
  orderNotes?: string
  status: OrderStatus
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  paymentReference?: string
  billSentAt?: string
  paidAt?: string
  items: OrderLineItem[]
  bill: OrderBillSummary
  rejectionReason?: string
  statusHistory: OrderStatusHistoryEntry[]
  createdAt: string
  updatedAt: string
  isDemoSeed?: boolean
}

export type RestaurantTable = {
  id: string
  code: string
  label: string
  capacity: number
  active: boolean
  createdAt?: string
  updatedAt?: string
}

export type DemoRole = 'owner' | 'kitchen'

export type DemoSession = {
  role: DemoRole
  displayName: string
  email?: string
  signedInAt: string
  isDemoOnly: boolean
}
