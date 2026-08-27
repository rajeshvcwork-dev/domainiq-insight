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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          credits_per_search: number
          currency: string
          id: number
          registration_fee_paise: number
          signup_credits: number
          updated_at: string
        }
        Insert: {
          credits_per_search?: number
          currency?: string
          id?: number
          registration_fee_paise?: number
          signup_credits?: number
          updated_at?: string
        }
        Update: {
          credits_per_search?: number
          currency?: string
          id?: number
          registration_fee_paise?: number
          signup_credits?: number
          updated_at?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          created_at: string
          delta: number
          domain: string | null
          id: string
          metadata: Json | null
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          delta: number
          domain?: string | null
          id?: string
          metadata?: Json | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          domain?: string | null
          id?: string
          metadata?: Json | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      domain_searches: {
        Row: {
          created_at: string
          domain: string
          first_searched_at: string
          id: string
          last_searched_at: string
          search_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          domain: string
          first_searched_at?: string
          id?: string
          last_searched_at?: string
          search_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          domain?: string
          first_searched_at?: string
          id?: string
          last_searched_at?: string
          search_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      knowledge_articles: {
        Row: {
          author_id: string | null
          best_practices: string
          body_md: string
          common_mistakes: string
          created_at: string
          executive_summary: string
          faq: Json
          id: string
          introduction: string
          is_cornerstone: boolean
          is_featured: boolean
          is_published: boolean
          keywords: string[]
          meta_description: string | null
          meta_title: string | null
          published_at: string | null
          reading_minutes: number
          related_metrics: string[]
          section: string
          slug: string
          title: string
          updated_at: string
          view_count: number
          why_it_matters: string
        }
        Insert: {
          author_id?: string | null
          best_practices?: string
          body_md?: string
          common_mistakes?: string
          created_at?: string
          executive_summary?: string
          faq?: Json
          id?: string
          introduction?: string
          is_cornerstone?: boolean
          is_featured?: boolean
          is_published?: boolean
          keywords?: string[]
          meta_description?: string | null
          meta_title?: string | null
          published_at?: string | null
          reading_minutes?: number
          related_metrics?: string[]
          section?: string
          slug: string
          title: string
          updated_at?: string
          view_count?: number
          why_it_matters?: string
        }
        Update: {
          author_id?: string | null
          best_practices?: string
          body_md?: string
          common_mistakes?: string
          created_at?: string
          executive_summary?: string
          faq?: Json
          id?: string
          introduction?: string
          is_cornerstone?: boolean
          is_featured?: boolean
          is_published?: boolean
          keywords?: string[]
          meta_description?: string | null
          meta_title?: string | null
          published_at?: string | null
          reading_minutes?: number
          related_metrics?: string[]
          section?: string
          slug?: string
          title?: string
          updated_at?: string
          view_count?: number
          why_it_matters?: string
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          amount_paise: number
          created_at: string
          credits_awarded: number
          currency: string
          id: string
          notes: Json | null
          razorpay_order_id: string
          razorpay_payment_id: string | null
          refund_note: string | null
          refunded_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_paise: number
          created_at?: string
          credits_awarded?: number
          currency?: string
          id?: string
          notes?: Json | null
          razorpay_order_id: string
          razorpay_payment_id?: string | null
          refund_note?: string | null
          refunded_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          credits_awarded?: number
          currency?: string
          id?: string
          notes?: Json | null
          razorpay_order_id?: string
          razorpay_payment_id?: string | null
          refund_note?: string | null
          refunded_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          credits: number
          email: string
          mobile: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credits?: number
          email: string
          mobile?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number
          email?: string
          mobile?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      refund_messages: {
        Row: {
          author_id: string | null
          author_role: string
          body: string
          created_at: string
          id: string
          is_internal: boolean
          request_id: string
        }
        Insert: {
          author_id?: string | null
          author_role?: string
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          request_id: string
        }
        Update: {
          author_id?: string | null
          author_role?: string
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_messages_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "refund_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      refund_requests: {
        Row: {
          admin_note: string | null
          ai_recommendation: string | null
          ai_summary: string | null
          created_at: string
          credits_consumed: number
          customer_email: string | null
          days_since_payment: number | null
          decided_at: string | null
          decided_by: string | null
          eligibility_notes: string | null
          id: string
          meets_standard_policy: boolean
          order_id: string | null
          reason: string
          refund_amount_paise: number | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_note?: string | null
          ai_recommendation?: string | null
          ai_summary?: string | null
          created_at?: string
          credits_consumed?: number
          customer_email?: string | null
          days_since_payment?: number | null
          decided_at?: string | null
          decided_by?: string | null
          eligibility_notes?: string | null
          id?: string
          meets_standard_policy?: boolean
          order_id?: string | null
          reason: string
          refund_amount_paise?: number | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          ai_recommendation?: string | null
          ai_summary?: string | null
          created_at?: string
          credits_consumed?: number
          customer_email?: string | null
          days_since_payment?: number | null
          decided_at?: string | null
          decided_by?: string | null
          eligibility_notes?: string | null
          id?: string
          meets_standard_policy?: boolean
          order_id?: string | null
          reason?: string
          refund_amount_paise?: number | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bump_article_views: { Args: { _slug: string }; Returns: undefined }
      consume_credit: { Args: { _domain: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
