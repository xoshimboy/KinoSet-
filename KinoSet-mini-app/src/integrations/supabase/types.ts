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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ads: {
        Row: {
          created_at: string
          duration_seconds: number
          ends_at: string | null
          id: string
          image_url: string | null
          is_active: boolean
          link_url: string | null
          placement: string
          reward_xp: number
          sort_order: number
          starts_at: string | null
          title: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          reward_xp?: number
          sort_order?: number
          starts_at?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_url?: string | null
          placement?: string
          reward_xp?: number
          sort_order?: number
          starts_at?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          value?: string | null
        }
        Update: {
          key?: string
          value?: string | null
        }
        Relationships: []
      }
      banners: {
        Row: {
          created_at: string
          id: string
          image_url: string
          movie_id: string | null
          sort_order: number | null
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url: string
          movie_id?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string
          movie_id?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banners_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_saved: {
        Row: {
          created_at: string
          id: string
          movie_id: string
          telegram_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movie_id: string
          telegram_id: number
        }
        Update: {
          created_at?: string
          id?: string
          movie_id?: string
          telegram_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "bot_saved_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_users: {
        Row: {
          admin_state: string | null
          awaiting_receipt: boolean
          first_name: string | null
          is_blocked: boolean
          is_vip: boolean
          joined_at: string
          last_active_at: string
          limit_count: number
          referred_by: number | null
          telegram_id: number
          username: string | null
          vip_expires_at: string | null
          vip_purchased_at: string | null
          watched_count: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          admin_state?: string | null
          awaiting_receipt?: boolean
          first_name?: string | null
          is_blocked?: boolean
          is_vip?: boolean
          joined_at?: string
          last_active_at?: string
          limit_count?: number
          referred_by?: number | null
          telegram_id: number
          username?: string | null
          vip_expires_at?: string | null
          vip_purchased_at?: string | null
          watched_count?: number
          xp?: number
        }
        Update: {
          admin_state?: string | null
          awaiting_receipt?: boolean
          first_name?: string | null
          is_blocked?: boolean
          is_vip?: boolean
          joined_at?: string
          last_active_at?: string
          limit_count?: number
          referred_by?: number | null
          telegram_id?: number
          username?: string | null
          vip_expires_at?: string | null
          vip_purchased_at?: string | null
          watched_count?: number
          xp?: number
        }
        Relationships: []
      }
      click_stats: {
        Row: {
          clicked_at: string
          id: string
          movie_id: string | null
        }
        ComputedFields: never
        Insert: {
          clicked_at?: string
          id?: string
          movie_id?: string | null
        }
        Update: {
          clicked_at?: string
          id?: string
          movie_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "click_stats_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      genre_images: {
        Row: {
          image_url: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          image_url: string
          slug: string
          updated_at?: string
        }
        Update: {
          image_url?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      movie_parts: {
        Row: {
          created_at: string
          id: string
          movie_id: string
          part_number: number
          tg_file_id: string | null
          title: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movie_id: string
          part_number: number
          tg_file_id?: string | null
          title?: string | null
          video_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          movie_id?: string
          part_number?: number
          tg_file_id?: string | null
          title?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movie_parts_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      movie_requests: {
        Row: {
          created_at: string
          id: string
          status: string
          telegram_id: number
          text: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: string
          telegram_id: number
          text: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          telegram_id?: number
          text?: string
        }
        Relationships: []
      }
      movies: {
        Row: {
          banner_url: string | null
          category: string
          channel_message_id: number | null
          channel_posted_at: string | null
          code: number | null
          country: string | null
          created_at: string
          description: string | null
          duration: number | null
          genre: string[] | null
          id: string
          is_featured: boolean | null
          is_published: boolean
          poster_url: string | null
          quality: string | null
          rating: number | null
          telegram_url: string | null
          tg_file_id: string | null
          title_original: string | null
          title_uz: string
          video_url: string | null
          views_count: number | null
          year: number | null
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          category?: string
          channel_message_id?: number | null
          channel_posted_at?: string | null
          code?: number | null
          country?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          genre?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean
          poster_url?: string | null
          quality?: string | null
          rating?: number | null
          telegram_url?: string | null
          tg_file_id?: string | null
          title_original?: string | null
          title_uz: string
          video_url?: string | null
          views_count?: number | null
          year?: number | null
        }
        Update: {
          banner_url?: string | null
          category?: string
          channel_message_id?: number | null
          channel_posted_at?: string | null
          code?: number | null
          country?: string | null
          created_at?: string
          description?: string | null
          duration?: number | null
          genre?: string[] | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean
          poster_url?: string | null
          quality?: string | null
          rating?: number | null
          telegram_url?: string | null
          tg_file_id?: string | null
          title_original?: string | null
          title_uz?: string
          video_url?: string | null
          views_count?: number | null
          year?: number | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          file_id: string | null
          id: string
          months_granted: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          telegram_id: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          file_id?: string | null
          id?: string
          months_granted?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          telegram_id: number
        }
        Update: {
          amount?: number
          created_at?: string
          file_id?: string | null
          id?: string
          months_granted?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          telegram_id?: number
        }
        Relationships: []
      }
      promo_codes: {
        Row: {
          code: string
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          max_uses: number
          note: string | null
          reward_movies: number
          reward_xp: number
          updated_at: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          reward_movies?: number
          reward_xp?: number
          updated_at?: string
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number
          note?: string | null
          reward_movies?: number
          reward_xp?: number
          updated_at?: string
          used_count?: number
        }
        Relationships: []
      }
      promo_redemptions: {
        Row: {
          created_at: string
          device_id: string | null
          id: string
          promo_id: string
          telegram_id: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id?: string | null
          id?: string
          promo_id: string
          telegram_id?: number | null
        }
        Update: {
          created_at?: string
          device_id?: string | null
          id?: string
          promo_id?: string
          telegram_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_promo_id_fkey"
            columns: ["promo_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      reels: {
        Row: {
          created_at: string
          id: string
          movie_id: string | null
          thumbnail_url: string | null
          title: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          movie_id?: string | null
          thumbnail_url?: string | null
          title: string
          video_url: string
        }
        Update: {
          created_at?: string
          id?: string
          movie_id?: string | null
          thumbnail_url?: string | null
          title?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "reels_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          day10_check_at: string
          id: string
          referred_id: number
          referrer_id: number
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day10_check_at: string
          id?: string
          referred_id: number
          referrer_id: number
          status?: string
        }
        Update: {
          created_at?: string
          day10_check_at?: string
          id?: string
          referred_id?: number
          referrer_id?: number
          status?: string
        }
        Relationships: []
      }
      watch_log: {
        Row: {
          id: string
          movie_id: string | null
          telegram_id: number
          title: string | null
          watched_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          movie_id?: string | null
          telegram_id: number
          title?: string | null
          watched_at?: string
        }
        Update: {
          id?: string
          movie_id?: string | null
          telegram_id?: number
          title?: string | null
          watched_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "watch_log_movie_id_fkey"
            columns: ["movie_id"]
            isOneToOne: false
            referencedRelation: "movies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
