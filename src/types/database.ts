export type StaffRole = 'owner' | 'manager' | 'kitchen' | 'waiter' | 'cashier'

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'completed'
  | 'cancelled'

export type PaymentStatus = 'pending' | 'authorized' | 'paid' | 'failed' | 'refunded'

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'online'

export type Database = {
  public: {
    Tables: {
      restaurants: {
        Row: {
          id: string
          slug: string
          name: string
          tagline: string | null
          address: string
          city: string
          state: string
          postal_code: string | null
          phones: string[]
          currency_code: string
          gst_enabled: boolean
          gst_rate_bps: number
          gstin: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          name: string
          tagline?: string | null
          address: string
          city: string
          state: string
          postal_code?: string | null
          phones?: string[]
          currency_code?: string
          gst_enabled?: boolean
          gst_rate_bps?: number
          gstin?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['restaurants']['Insert']>
      }
      profiles: {
        Row: {
          id: string
          restaurant_id: string | null
          full_name: string
          role: StaffRole
          phone: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          restaurant_id?: string | null
          full_name: string
          role?: StaffRole
          phone?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      restaurant_tables: {
        Row: {
          id: string
          restaurant_id: string
          table_code: string
          display_name: string
          capacity: number
          qr_token: string
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          table_code: string
          display_name: string
          capacity?: number
          qr_token?: string
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['restaurant_tables']['Insert']>
      }
      categories: {
        Row: {
          id: string
          restaurant_id: string
          slug: string
          name: string
          description: string | null
          sort_order: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          slug: string
          name: string
          description?: string | null
          sort_order?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['categories']['Insert']>
      }
      menu_items: {
        Row: {
          id: string
          restaurant_id: string
          category_id: string
          slug: string
          name: string
          description: string | null
          price_paise: number
          image_url: string | null
          is_veg: boolean
          is_featured: boolean
          needs_price_review: boolean
          is_available: boolean
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          category_id: string
          slug: string
          name: string
          description?: string | null
          price_paise: number
          image_url?: string | null
          is_veg?: boolean
          is_featured?: boolean
          needs_price_review?: boolean
          is_available?: boolean
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['menu_items']['Insert']>
      }
      orders: {
        Row: {
          id: string
          restaurant_id: string
          table_id: string | null
          order_number: string
          customer_session_token: string | null
          customer_name: string | null
          customer_phone: string | null
          status: OrderStatus
          subtotal_paise: number
          tax_paise: number
          discount_paise: number
          total_paise: number
          special_instructions: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          table_id?: string | null
          order_number: string
          customer_session_token?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          status?: OrderStatus
          subtotal_paise: number
          tax_paise?: number
          discount_paise?: number
          total_paise: number
          special_instructions?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          restaurant_id: string
          menu_item_id: string
          item_name: string
          unit_price_paise: number
          quantity: number
          line_total_paise: number
          special_instructions: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          order_id: string
          restaurant_id: string
          menu_item_id: string
          item_name: string
          unit_price_paise: number
          quantity: number
          line_total_paise: number
          special_instructions?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>
      }
      payments: {
        Row: {
          id: string
          order_id: string
          restaurant_id: string
          amount_paise: number
          method: PaymentMethod
          status: PaymentStatus
          provider_reference: string | null
          paid_at: string | null
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          order_id: string
          restaurant_id: string
          amount_paise: number
          method: PaymentMethod
          status?: PaymentStatus
          provider_reference?: string | null
          paid_at?: string | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['payments']['Insert']>
      }
      order_status_history: {
        Row: {
          id: string
          order_id: string
          restaurant_id: string
          from_status: OrderStatus | null
          to_status: OrderStatus
          changed_by: string | null
          note: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          restaurant_id: string
          from_status?: OrderStatus | null
          to_status: OrderStatus
          changed_by?: string | null
          note?: string | null
          created_at?: string
        }
        Update: Partial<Database['public']['Tables']['order_status_history']['Insert']>
      }
    }
  }
}
