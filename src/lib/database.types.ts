export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          display_name: string
          avatar_url: string | null
          is_admin: boolean
          points: number
          last_login_date: string | null
          login_streak: number
          created_at: string
        }
        Insert: {
          id: string
          email: string
          display_name: string
          avatar_url?: string | null
          is_admin?: boolean
          points?: number
          last_login_date?: string | null
          login_streak?: number
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          display_name?: string
          avatar_url?: string | null
          is_admin?: boolean
          points?: number
          last_login_date?: string | null
          login_streak?: number
          created_at?: string
        }
      }
      posts: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          image_url: string | null
          is_pinned: boolean
          category_id: string | null
          is_free: boolean
          points_required: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          image_url?: string | null
          is_pinned?: boolean
          category_id?: string | null
          is_free?: boolean
          points_required?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          image_url?: string | null
          is_pinned?: boolean
          category_id?: string | null
          is_free?: boolean
          points_required?: number
          created_at?: string
          updated_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          post_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          content?: string
          created_at?: string
        }
      }
      polls: {
        Row: {
          id: string
          post_id: string
          question: string
          ends_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          question: string
          ends_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          question?: string
          ends_at?: string | null
          created_at?: string
        }
      }
      poll_options: {
        Row: {
          id: string
          poll_id: string
          option_text: string
          votes_count: number
        }
        Insert: {
          id?: string
          poll_id: string
          option_text: string
          votes_count?: number
        }
        Update: {
          id?: string
          poll_id?: string
          option_text?: string
          votes_count?: number
        }
      }
      poll_votes: {
        Row: {
          id: string
          poll_id: string
          option_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          poll_id: string
          option_id: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          poll_id?: string
          option_id?: string
          user_id?: string
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string
          order: number
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description: string
          order?: number
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string
          order?: number
          created_at?: string
        }
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          post_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          post_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          post_id?: string
          created_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          amount: number
          type: string
          description: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          amount: number
          type: string
          description: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          amount?: number
          type?: string
          description?: string
          created_at?: string
        }
      }
      products: {
        Row: {
          id: string
          symbol: string
          name: string
          product_type: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          symbol: string
          name: string
          product_type?: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          symbol?: string
          name?: string
          product_type?: string
          is_active?: boolean
          created_at?: string
        }
      }
      strategies: {
        Row: {
          id: string
          name: string
          description: string | null
          code_path: string | null
          tier: string
          author_id: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          code_path?: string | null
          tier?: string
          author_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          code_path?: string | null
          tier?: string
          author_id?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      backtest_results: {
        Row: {
          id: string
          strategy_id: string
          product_id: string
          start_date: string
          end_date: string
          total_return: number
          annual_return: number
          sharpe_ratio: number
          max_drawdown: number
          win_rate: number
          profit_factor: number
          total_trades: number
          calmar_ratio: number
          equity_curve: Json | null
          result_json: Json | null
          executed_at: string
        }
        Insert: {
          id?: string
          strategy_id: string
          product_id: string
          start_date: string
          end_date: string
          total_return?: number
          annual_return?: number
          sharpe_ratio?: number
          max_drawdown?: number
          win_rate?: number
          profit_factor?: number
          total_trades?: number
          calmar_ratio?: number
          equity_curve?: Json | null
          result_json?: Json | null
          executed_at?: string
        }
        Update: {
          id?: string
          strategy_id?: string
          product_id?: string
          start_date?: string
          end_date?: string
          total_return?: number
          annual_return?: number
          sharpe_ratio?: number
          max_drawdown?: number
          win_rate?: number
          profit_factor?: number
          total_trades?: number
          calmar_ratio?: number
          equity_curve?: Json | null
          result_json?: Json | null
          executed_at?: string
        }
      }
      signals: {
        Row: {
          id: string
          strategy_id: string
          product_id: string
          signal_type: string
          price: number
          confidence: number
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          strategy_id: string
          product_id: string
          signal_type: string
          price: number
          confidence?: number
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          strategy_id?: string
          product_id?: string
          signal_type?: string
          price?: number
          confidence?: number
          metadata?: Json | null
          created_at?: string
        }
      }
      user_tiers: {
        Row: {
          id: string
          user_id: string
          tier: string
          expires_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tier?: string
          expires_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tier?: string
          expires_at?: string | null
          created_at?: string
        }
      }
      strategy_versions: {
        Row: {
          id: string
          strategy_id: string
          version: number
          code_content: string | null
          uploaded_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          strategy_id: string
          version?: number
          code_content?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          strategy_id?: string
          version?: number
          code_content?: string | null
          uploaded_by?: string | null
          created_at?: string
        }
      }
    }
  }
}
