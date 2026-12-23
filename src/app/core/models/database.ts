export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      sales: {
        Row: { id: string; created_at: string; sold_at: string; customer_name: string; product_name: string; model: string; serial_number: string; payment_type: 'contado' | 'credito'; payment_method: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro'; total_amount: number; down_payment: number; installment_count: number; first_due_date: string | null; notes: string }
        Insert: { id?: string; created_at?: string; sold_at?: string; customer_name: string; product_name: string; model?: string; serial_number?: string; payment_type: 'contado' | 'credito'; payment_method: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro'; total_amount: number; down_payment?: number; installment_count?: number; first_due_date?: string | null; notes?: string }
        Update: { id?: string; created_at?: string; sold_at?: string; customer_name?: string; product_name?: string; model?: string; serial_number?: string; payment_type?: 'contado' | 'credito'; payment_method?: 'efectivo' | 'transferencia' | 'tarjeta' | 'otro'; total_amount?: number; down_payment?: number; installment_count?: number; first_due_date?: string | null; notes?: string }
        Relationships: []
      }
      sale_payments: {
        Row: { id: string; sale_id: string; installment_number: number; amount: number; paid_at: string; created_at: string }
        Insert: { id?: string; sale_id: string; installment_number: number; amount: number; paid_at?: string; created_at?: string }
        Update: { id?: string; sale_id?: string; installment_number?: number; amount?: number; paid_at?: string; created_at?: string }
        Relationships: [{ foreignKeyName: 'sale_payments_sale_id_fkey'; columns: ['sale_id']; isOneToOne: false; referencedRelation: 'sales'; referencedColumns: ['id'] }]
      }
      productos: {
        Row: {
          categoria: string
          created_at: string | null
          descripcion: string
          destacado: boolean
          especificaciones: Json
          estado: string
          id: string
          imagenes: string[]
          imagenUrl: string | null
          nombre: string
          precio: number
          search_text: string | null
        }
        Insert: {
          categoria: string
          created_at?: string | null
          descripcion?: string
          destacado?: boolean
          especificaciones?: Json
          estado: string
          id?: string
          imagenes?: string[]
          imagenUrl?: string | null
          nombre: string
          precio: number
          search_text?: string | null
        }
        Update: {
          categoria?: string
          created_at?: string | null
          descripcion?: string
          destacado?: boolean
          especificaciones?: Json
          estado?: string
          id?: string
          imagenes?: string[]
          imagenUrl?: string | null
          nombre?: string
          precio?: number
          search_text?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      record_sale_payment: { Args: { p_sale_id: string; p_installment: number }; Returns: undefined }
      sales_overview: { Args: { p_page?: number; p_search?: string; p_filter?: string }; Returns: Json }
      catalog_categories: {
        Args: never
        Returns: {
          categoria: string
        }[]
      }
      catalog_products: {
        Args: {
          active_only?: boolean
          category_name?: string
          featured_only?: boolean
          search_term?: string
        }
        Returns: {
          categoria: string
          created_at: string | null
          descripcion: string
          destacado: boolean
          especificaciones: Json
          estado: string
          id: string
          imagenes: string[]
          imagenUrl: string | null
          nombre: string
          precio: number
          search_text: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "productos"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      normalize_catalog_text: { Args: { value: string }; Returns: string }
      product_image_is_referenced: {
        Args: { object_name: string }
        Returns: boolean
      }
      valid_product_specifications: { Args: { value: Json }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
