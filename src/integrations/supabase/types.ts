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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          created_at: string
          email: string | null
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_invitations: {
        Row: {
          accepted_at: string | null
          accepted_user_id: string | null
          created_at: string
          display_name: string | null
          email_last_error: string | null
          email_last_sent_at: string | null
          email_normalized: string
          email_send_count: number
          email_status: string
          id: string
          invited_by: string
          revoked_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          display_name?: string | null
          email_last_error?: string | null
          email_last_sent_at?: string | null
          email_normalized: string
          email_send_count?: number
          email_status?: string
          id?: string
          invited_by: string
          revoked_at?: string | null
          title?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_user_id?: string | null
          created_at?: string
          display_name?: string | null
          email_last_error?: string | null
          email_last_sent_at?: string | null
          email_normalized?: string
          email_send_count?: number
          email_status?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          title?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          auto_capture_at: string | null
          buffer_minutes: number
          cancelled_at: string | null
          category_slug: string | null
          completed_at: string | null
          created_at: string
          currency: string
          customer_approved_at: string | null
          customer_id: string
          decline_reason: string | null
          details: string | null
          duration_minutes: number
          end_at: string | null
          hold_scheduled_at: string | null
          id: string
          idempotency_key: string | null
          job_id: string | null
          occupied_end_at: string | null
          overran_window: boolean
          payment_action_needed: boolean
          payment_method_id: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          platform_fee_cents: number | null
          provider_id: string | null
          provider_name_snapshot: string | null
          quote_id: string | null
          scheduled_date: string
          scheduled_time: string
          service: string
          service_address: string
          service_fee_cents: number | null
          service_request_id: string | null
          service_slug: string | null
          service_timezone: string | null
          service_zip: string | null
          start_at: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["booking_status"]
          subtotal_cents: number | null
          total_cents: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_capture_at?: string | null
          buffer_minutes?: number
          cancelled_at?: string | null
          category_slug?: string | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_approved_at?: string | null
          customer_id: string
          decline_reason?: string | null
          details?: string | null
          duration_minutes?: number
          end_at?: string | null
          hold_scheduled_at?: string | null
          id?: string
          idempotency_key?: string | null
          job_id?: string | null
          occupied_end_at?: string | null
          overran_window?: boolean
          payment_action_needed?: boolean
          payment_method_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          platform_fee_cents?: number | null
          provider_id?: string | null
          provider_name_snapshot?: string | null
          quote_id?: string | null
          scheduled_date: string
          scheduled_time: string
          service: string
          service_address: string
          service_fee_cents?: number | null
          service_request_id?: string | null
          service_slug?: string | null
          service_timezone?: string | null
          service_zip?: string | null
          start_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          subtotal_cents?: number | null
          total_cents?: number | null
          updated_at?: string
        }
        Update: {
          auto_capture_at?: string | null
          buffer_minutes?: number
          cancelled_at?: string | null
          category_slug?: string | null
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_approved_at?: string | null
          customer_id?: string
          decline_reason?: string | null
          details?: string | null
          duration_minutes?: number
          end_at?: string | null
          hold_scheduled_at?: string | null
          id?: string
          idempotency_key?: string | null
          job_id?: string | null
          occupied_end_at?: string | null
          overran_window?: boolean
          payment_action_needed?: boolean
          payment_method_id?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          platform_fee_cents?: number | null
          provider_id?: string | null
          provider_name_snapshot?: string | null
          quote_id?: string | null
          scheduled_date?: string
          scheduled_time?: string
          service?: string
          service_address?: string
          service_fee_cents?: number | null
          service_request_id?: string | null
          service_slug?: string | null
          service_timezone?: string | null
          service_zip?: string | null
          start_at?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          subtotal_cents?: number | null
          total_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "provider_quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      connected_customers: {
        Row: {
          created_at: string
          stripe_account_id: string
          stripe_customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          stripe_account_id: string
          stripe_customer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          stripe_account_id?: string
          stripe_customer_id?: string
          user_id?: string
        }
        Relationships: []
      }
      customer_addresses: {
        Row: {
          city: string
          created_at: string
          id: string
          is_default: boolean
          label: string
          lat: number | null
          lng: number | null
          state: string
          street: string
          unit: string
          updated_at: string
          user_id: string
          zip: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          lat?: number | null
          lng?: number | null
          state?: string
          street?: string
          unit?: string
          updated_at?: string
          user_id?: string
          zip: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          lat?: number | null
          lng?: number | null
          state?: string
          street?: string
          unit?: string
          updated_at?: string
          user_id?: string
          zip?: string
        }
        Relationships: []
      }
      customer_billing: {
        Row: {
          created_at: string
          stripe_customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          stripe_customer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          stripe_customer_id?: string
          user_id?: string
        }
        Relationships: []
      }
      early_access: {
        Row: {
          city: string | null
          created_at: string
          email: string
          email_normalized: string
          full_name: string
          id: string
          location: string
          service_interest: string
          service_slug: string | null
          source: string
          state: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          email: string
          email_normalized: string
          full_name: string
          id?: string
          location: string
          service_interest?: string
          service_slug?: string | null
          source?: string
          state?: string | null
          zip?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          email?: string
          email_normalized?: string
          full_name?: string
          id?: string
          location?: string
          service_interest?: string
          service_slug?: string | null
          source?: string
          state?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      job_documents: {
        Row: {
          created_at: string
          customer_id: string
          external_url: string | null
          id: string
          job_id: string
          kind: Database["public"]["Enums"]["job_document_kind"]
          metadata: NonNullable<Json>
          storage_path: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          external_url?: string | null
          id?: string
          job_id: string
          kind?: Database["public"]["Enums"]["job_document_kind"]
          metadata?: NonNullable<Json>
          storage_path?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          external_url?: string | null
          id?: string
          job_id?: string
          kind?: Database["public"]["Enums"]["job_document_kind"]
          metadata?: NonNullable<Json>
          storage_path?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_documents_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      launch_areas: {
        Row: {
          active: boolean
          category_slug: string
          city: string | null
          created_at: string
          created_by: string | null
          id: string
          service_slug: string | null
          state: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category_slug: string
          city?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          service_slug?: string | null
          state?: string | null
          zip: string
        }
        Update: {
          active?: boolean
          category_slug?: string
          city?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          service_slug?: string | null
          state?: string | null
          zip?: string
        }
        Relationships: []
      }
      launch_rate_limits: {
        Row: {
          attempts: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          key: string
          window_start: string
        }
        Update: {
          attempts?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      launch_settings: {
        Row: {
          id: boolean
          mode: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          mode?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      launch_waitlist: {
        Row: {
          category_slug: string
          city: string | null
          consent_at: string
          created_at: string
          email: string
          email_normalized: string
          id: string
          notified_at: string | null
          notify_attempts: number
          service_label: string | null
          service_slug: string | null
          source: string
          state: string | null
          user_id: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          category_slug: string
          city?: string | null
          consent_at: string
          created_at?: string
          email: string
          email_normalized: string
          id?: string
          notified_at?: string | null
          notify_attempts?: number
          service_label?: string | null
          service_slug?: string | null
          source?: string
          state?: string | null
          user_id?: string | null
          zip: string
        }
        Update: {
          category_slug?: string
          city?: string | null
          consent_at?: string
          created_at?: string
          email?: string
          email_normalized?: string
          id?: string
          notified_at?: string | null
          notify_attempts?: number
          service_label?: string | null
          service_slug?: string | null
          source?: string
          state?: string | null
          user_id?: string | null
          zip?: string
        }
        Relationships: []
      }
      owner_notifications: {
        Row: {
          attempts: number
          created_at: string
          key: string
          kind: string
          last_error: string | null
          payload: NonNullable<Json>
          reply_to: string | null
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          key: string
          kind: string
          last_error?: string | null
          payload?: NonNullable<Json>
          reply_to?: string | null
          sent_at?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          key?: string
          kind?: string
          last_error?: string | null
          payload?: NonNullable<Json>
          reply_to?: string | null
          sent_at?: string | null
          status?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_cents: number
          booking_id: string
          connected_account_id: string | null
          created_at: string
          fee_cents: number
          id: string
          kind: string
          payment_intent_id: string | null
          status: string
          transfer_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          booking_id: string
          connected_account_id?: string | null
          created_at?: string
          fee_cents?: number
          id?: string
          kind?: string
          payment_intent_id?: string | null
          status: string
          transfer_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          booking_id?: string
          connected_account_id?: string | null
          created_at?: string
          fee_cents?: number
          id?: string
          kind?: string
          payment_intent_id?: string | null
          status?: string
          transfer_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      proconnect_call_logs: {
        Row: {
          created_at: string
          created_by: string | null
          follow_up_at: string | null
          id: string
          kind: string
          language: string
          lead_id: string
          outcome: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          follow_up_at?: string | null
          id?: string
          kind: string
          language?: string
          lead_id: string
          outcome: string
          summary?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          follow_up_at?: string | null
          id?: string
          kind?: string
          language?: string
          lead_id?: string
          outcome?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "proconnect_call_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "proconnect_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      proconnect_leads: {
        Row: {
          business_name: string
          category_slug: string
          city: string
          consent_at: string | null
          consent_source: string | null
          consent_status: string
          contact_name: string | null
          created_at: string
          created_by: string | null
          do_not_call: boolean
          email: string | null
          id: string
          is_demo: boolean
          next_follow_up_at: string | null
          notes: string | null
          opted_out_at: string | null
          phone: string | null
          preferred_language: string
          provider_interest_id: string | null
          signed_up_user_id: string | null
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_name: string
          category_slug: string
          city: string
          consent_at?: string | null
          consent_source?: string | null
          consent_status?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          do_not_call?: boolean
          email?: string | null
          id?: string
          is_demo?: boolean
          next_follow_up_at?: string | null
          notes?: string | null
          opted_out_at?: string | null
          phone?: string | null
          preferred_language?: string
          provider_interest_id?: string | null
          signed_up_user_id?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          business_name?: string
          category_slug?: string
          city?: string
          consent_at?: string | null
          consent_source?: string | null
          consent_status?: string
          contact_name?: string | null
          created_at?: string
          created_by?: string | null
          do_not_call?: boolean
          email?: string | null
          id?: string
          is_demo?: boolean
          next_follow_up_at?: string | null
          notes?: string | null
          opted_out_at?: string | null
          phone?: string | null
          preferred_language?: string
          provider_interest_id?: string | null
          signed_up_user_id?: string | null
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      proconnect_settings: {
        Row: {
          ai_disclosure_script: boolean
          calling_hours_policy: boolean
          dnc_registry_scrub: boolean
          id: boolean
          recording_consent_policy: boolean
          tcpa_reviewed: boolean
          updated_at: string
          updated_by: string | null
          written_consent_capture: boolean
        }
        ComputedFields: never
        Insert: {
          ai_disclosure_script?: boolean
          calling_hours_policy?: boolean
          dnc_registry_scrub?: boolean
          id?: boolean
          recording_consent_policy?: boolean
          tcpa_reviewed?: boolean
          updated_at?: string
          updated_by?: string | null
          written_consent_capture?: boolean
        }
        Update: {
          ai_disclosure_script?: boolean
          calling_hours_policy?: boolean
          dnc_registry_scrub?: boolean
          id?: boolean
          recording_consent_policy?: boolean
          tcpa_reviewed?: boolean
          updated_at?: string
          updated_by?: string | null
          written_consent_capture?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_provider: boolean
          phone: string | null
          phone_e164: string | null
          provider_since: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          is_provider?: boolean
          phone?: string | null
          phone_e164?: string | null
          provider_since?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_provider?: boolean
          phone?: string | null
          phone_e164?: string | null
          provider_since?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      provider_availability: {
        Row: {
          created_at: string
          end_minute: number
          id: string
          provider_id: string
          start_minute: number
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_minute: number
          id?: string
          provider_id: string
          start_minute: number
          updated_at?: string
          weekday: number
        }
        Update: {
          created_at?: string
          end_minute?: number
          id?: string
          provider_id?: string
          start_minute?: number
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
      provider_document_requests: {
        Row: {
          attempts: number
          created_at: string
          id: string
          last_error: string | null
          request_day: string
          requested_by: string
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          request_day?: string
          requested_by: string
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          request_day?: string
          requested_by?: string
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_documents: {
        Row: {
          admin_note: string | null
          created_at: string
          doc_type: string
          file_name: string
          id: string
          mime_type: string
          reviewed_at: string | null
          reviewed_by: string | null
          size_bytes: number
          status: string
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          doc_type: string
          file_name: string
          id?: string
          mime_type: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes: number
          status?: string
          storage_path: string
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          doc_type?: string
          file_name?: string
          id?: string
          mime_type?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          size_bytes?: number
          status?: string
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_interest: {
        Row: {
          business_name: string | null
          category_label: string
          category_slug: string
          city: string | null
          created_at: string
          email: string
          email_normalized: string | null
          fbclid: string | null
          full_name: string
          id: string
          note: string | null
          phone: string | null
          state: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          years_experience: number | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string | null
          category_label?: string
          category_slug: string
          city?: string | null
          created_at?: string
          email: string
          email_normalized?: string | null
          fbclid?: string | null
          full_name: string
          id?: string
          note?: string | null
          phone?: string | null
          state?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          years_experience?: number | null
          zip: string
        }
        Update: {
          business_name?: string | null
          category_label?: string
          category_slug?: string
          city?: string | null
          created_at?: string
          email?: string
          email_normalized?: string | null
          fbclid?: string | null
          full_name?: string
          id?: string
          note?: string | null
          phone?: string | null
          state?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          years_experience?: number | null
          zip?: string
        }
        Relationships: []
      }
      provider_onboarding_emails: {
        Row: {
          attempts: number
          claim_token: string | null
          claimed_at: string | null
          created_at: string
          kind: string
          last_error: string | null
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          kind: string
          last_error?: string | null
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          attempts?: number
          claim_token?: string | null
          claimed_at?: string | null
          created_at?: string
          kind?: string
          last_error?: string | null
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_payout_accounts: {
        Row: {
          charges_enabled: boolean
          created_at: string
          details_submitted: boolean
          payouts_enabled: boolean
          provider_id: string
          stripe_account_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          charges_enabled?: boolean
          created_at?: string
          details_submitted?: boolean
          payouts_enabled?: boolean
          provider_id: string
          stripe_account_id: string
          updated_at?: string
        }
        Update: {
          charges_enabled?: boolean
          created_at?: string
          details_submitted?: boolean
          payouts_enabled?: boolean
          provider_id?: string
          stripe_account_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      provider_price_requests: {
        Row: {
          created_at: string
          id: string
          proposed_price_cents: number
          provider_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          service_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proposed_price_cents: number
          provider_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          proposed_price_cents?: number
          provider_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_price_requests_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "provider_services"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_profiles: {
        Row: {
          accepting_bookings: boolean
          availability: string | null
          bio: string | null
          business_name: string
          created_at: string
          default_duration_minutes: number
          id: string
          interest_claimed_at: string | null
          phone: string | null
          service_area: string | null
          service_category: string | null
          service_radius_miles: number | null
          service_zip: string | null
          starting_price: number | null
          travel_buffer_minutes: number
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          accepting_bookings?: boolean
          availability?: string | null
          bio?: string | null
          business_name?: string
          created_at?: string
          default_duration_minutes?: number
          id?: string
          interest_claimed_at?: string | null
          phone?: string | null
          service_area?: string | null
          service_category?: string | null
          service_radius_miles?: number | null
          service_zip?: string | null
          starting_price?: number | null
          travel_buffer_minutes?: number
          updated_at?: string
          user_id: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          accepting_bookings?: boolean
          availability?: string | null
          bio?: string | null
          business_name?: string
          created_at?: string
          default_duration_minutes?: number
          id?: string
          interest_claimed_at?: string | null
          phone?: string | null
          service_area?: string | null
          service_category?: string | null
          service_radius_miles?: number | null
          service_zip?: string | null
          starting_price?: number | null
          travel_buffer_minutes?: number
          updated_at?: string
          user_id?: string
          verification_status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: []
      }
      provider_quotes: {
        Row: {
          created_at: string
          currency: string
          earliest_availability: string
          id: string
          included_work: string[]
          is_demo: boolean
          job_id: string
          notes: string | null
          price: number
          provider_id: string | null
          provider_name_snapshot: string
          status: Database["public"]["Enums"]["quote_status"]
          updated_at: string
          warranty: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          earliest_availability?: string
          id?: string
          included_work?: string[]
          is_demo?: boolean
          job_id: string
          notes?: string | null
          price?: number
          provider_id?: string | null
          provider_name_snapshot?: string
          status?: Database["public"]["Enums"]["quote_status"]
          updated_at?: string
          warranty?: string
        }
        Update: {
          created_at?: string
          currency?: string
          earliest_availability?: string
          id?: string
          included_work?: string[]
          is_demo?: boolean
          job_id?: string
          notes?: string | null
          price?: number
          provider_id?: string | null
          provider_name_snapshot?: string
          status?: Database["public"]["Enums"]["quote_status"]
          updated_at?: string
          warranty?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_quotes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_services: {
        Row: {
          approved_price_cents: number | null
          category_label: string
          category_slug: string
          created_at: string
          id: string
          is_primary: boolean
          price_approved_at: string | null
          price_approved_by: string | null
          price_cents: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved_price_cents?: number | null
          category_label?: string
          category_slug: string
          created_at?: string
          id?: string
          is_primary?: boolean
          price_approved_at?: string | null
          price_approved_by?: string | null
          price_cents?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_price_cents?: number | null
          category_label?: string
          category_slug?: string
          created_at?: string
          id?: string
          is_primary?: boolean
          price_approved_at?: string | null
          price_approved_by?: string | null
          price_cents?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_setup: {
        Row: {
          business_type: string
          category_slugs: string[]
          created_at: string
          full_name: string
          other_service_description: string | null
          phone: string
          service_slugs: string[]
          state: string
          submitted_at: string | null
          trade_license_required: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_type?: string
          category_slugs?: string[]
          created_at?: string
          full_name?: string
          other_service_description?: string | null
          phone?: string
          service_slugs?: string[]
          state?: string
          submitted_at?: string | null
          trade_license_required?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          business_type?: string
          category_slugs?: string[]
          created_at?: string
          full_name?: string
          other_service_description?: string | null
          phone?: string
          service_slugs?: string[]
          state?: string
          submitted_at?: string | null
          trade_license_required?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_time_off: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          provider_id: string
          reason: string
          starts_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          provider_id: string
          reason?: string
          starts_at: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          provider_id?: string
          reason?: string
          starts_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount_cents: number
          booking_id: string
          created_at: string
          created_by: string | null
          id: string
          payment_id: string | null
          reason: string | null
          status: string
          stripe_refund_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          booking_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          payment_id?: string | null
          reason?: string | null
          status: string
          stripe_refund_id?: string | null
        }
        Update: {
          amount_cents?: number
          booking_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          payment_id?: string | null
          reason?: string | null
          status?: string
          stripe_refund_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          subject_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          subject_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          subject_id?: string | null
        }
        Relationships: []
      }
      service_orders: {
        Row: {
          booking_id: string | null
          category_slug: string
          contact_phone: string | null
          created_at: string
          currency: string
          customer_id: string
          details: string | null
          id: string
          idempotency_key: string
          matched_provider_id: string | null
          order_number: string
          package: string
          package_label: string
          payment_method_id: string | null
          payment_status: string
          placed_at: string | null
          preferred_date: string
          preferred_window: string
          service_address: string
          service_fee_cents: number
          service_name: string
          service_slug: string
          service_timezone: string
          service_zip: string
          status: string
          stripe_setup_intent_id: string | null
          subtotal_cents: number
          total_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          category_slug: string
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id: string
          details?: string | null
          id?: string
          idempotency_key: string
          matched_provider_id?: string | null
          order_number?: string
          package: string
          package_label: string
          payment_method_id?: string | null
          payment_status?: string
          placed_at?: string | null
          preferred_date: string
          preferred_window: string
          service_address: string
          service_fee_cents: number
          service_name: string
          service_slug: string
          service_timezone: string
          service_zip: string
          status?: string
          stripe_setup_intent_id?: string | null
          subtotal_cents: number
          total_cents: number
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          category_slug?: string
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id?: string
          details?: string | null
          id?: string
          idempotency_key?: string
          matched_provider_id?: string | null
          order_number?: string
          package?: string
          package_label?: string
          payment_method_id?: string | null
          payment_status?: string
          placed_at?: string | null
          preferred_date?: string
          preferred_window?: string
          service_address?: string
          service_fee_cents?: number
          service_name?: string
          service_slug?: string
          service_timezone?: string
          service_zip?: string
          status?: string
          stripe_setup_intent_id?: string | null
          subtotal_cents?: number
          total_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      service_requests: {
        Row: {
          accepted_quote_id: string | null
          after_image_path: string | null
          ai_confidence: number | null
          ai_diagnosis: Json | null
          before_image_path: string | null
          category_label: string
          category_slug: string
          completed_at: string | null
          contact_phone: string | null
          created_at: string
          currency: string
          customer_id: string
          customer_note: string
          estimated_minutes: number
          expected_price_high: number
          expected_price_low: number
          id: string
          preferred_date: string | null
          preferred_time: string | null
          preferred_window: string | null
          problem_statement: string
          safety_steps: string[]
          scope_of_work: string[]
          service_address: string
          status: Database["public"]["Enums"]["job_status"]
          status_before_booking:
            | Database["public"]["Enums"]["job_status"]
            | null
          updated_at: string
          urgency: string
          verification_note: string | null
          verification_status: Database["public"]["Enums"]["verification_result"]
          verified_at: string | null
          warranty_notes: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_quote_id?: string | null
          after_image_path?: string | null
          ai_confidence?: number | null
          ai_diagnosis?: Json | null
          before_image_path?: string | null
          category_label?: string
          category_slug?: string
          completed_at?: string | null
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id: string
          customer_note?: string
          estimated_minutes?: number
          expected_price_high?: number
          expected_price_low?: number
          id?: string
          preferred_date?: string | null
          preferred_time?: string | null
          preferred_window?: string | null
          problem_statement?: string
          safety_steps?: string[]
          scope_of_work?: string[]
          service_address?: string
          status?: Database["public"]["Enums"]["job_status"]
          status_before_booking?:
            | Database["public"]["Enums"]["job_status"]
            | null
          updated_at?: string
          urgency?: string
          verification_note?: string | null
          verification_status?: Database["public"]["Enums"]["verification_result"]
          verified_at?: string | null
          warranty_notes?: string | null
        }
        Update: {
          accepted_quote_id?: string | null
          after_image_path?: string | null
          ai_confidence?: number | null
          ai_diagnosis?: Json | null
          before_image_path?: string | null
          category_label?: string
          category_slug?: string
          completed_at?: string | null
          contact_phone?: string | null
          created_at?: string
          currency?: string
          customer_id?: string
          customer_note?: string
          estimated_minutes?: number
          expected_price_high?: number
          expected_price_low?: number
          id?: string
          preferred_date?: string | null
          preferred_time?: string | null
          preferred_window?: string | null
          problem_statement?: string
          safety_steps?: string[]
          scope_of_work?: string[]
          service_address?: string
          status?: Database["public"]["Enums"]["job_status"]
          status_before_booking?:
            | Database["public"]["Enums"]["job_status"]
            | null
          updated_at?: string
          urgency?: string
          verification_note?: string | null
          verification_status?: Database["public"]["Enums"]["verification_result"]
          verified_at?: string | null
          warranty_notes?: string | null
        }
        Relationships: []
      }
      stripe_events: {
        Row: {
          id: string
          received_at: string
          type: string
        }
        ComputedFields: never
        Insert: {
          id: string
          received_at?: string
          type: string
        }
        Update: {
          id?: string
          received_at?: string
          type?: string
        }
        Relationships: []
      }
      subscribers: {
        Row: {
          consent_at: string
          created_at: string
          email: string
          email_normalized: string
          id: string
          source: string
          status: string
          unsubscribe_token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_at?: string
          created_at?: string
          email: string
          email_normalized: string
          id?: string
          source?: string
          status?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Update: {
          consent_at?: string
          created_at?: string
          email?: string
          email_normalized?: string
          id?: string
          source?: string
          status?: string
          unsubscribe_token?: string
          updated_at?: string
        }
        Relationships: []
      }
      super_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      us_zip3_zones: {
        Row: {
          time_zone: string
          zip3: string
        }
        ComputedFields: never
        Insert: {
          time_zone: string
          zip3: string
        }
        Update: {
          time_zone?: string
          zip3?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_get_provider_preview: {
        Args: { _user_id: string }
        Returns: {
          bio: string
          business_name: string
          default_duration_minutes: number
          service_area: string
          service_category: string
          service_radius_miles: number
          service_zip: string
          starting_price: number
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }[]
      }
      admin_list_providers: {
        Args: Record<PropertyKey, never>
        Returns: {
          bio: string
          business_name: string
          created_at: string
          email: string
          full_name: string
          phone: string
          service_area: string
          service_category: string
          service_zip: string
          starting_price: number
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }[]
      }
      admin_reject_provider_price: {
        Args: { _service_id: string }
        Returns: undefined
      }
      admin_review_provider_document: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      admin_review_provider_price: {
        Args: { _price_cents: number; _service_id: string }
        Returns: undefined
      }
      admin_set_provider_verification: {
        Args: {
          _status: Database["public"]["Enums"]["verification_status"]
          _user_id: string
        }
        Returns: undefined
      }
      audit_action_is_restricted: {
        Args: { _action: string }
        Returns: boolean
      }
      can_read_booked_job_media: { Args: { _name: string }; Returns: boolean }
      can_remove_provider_document_file: {
        Args: { _name: string }
        Returns: boolean
      }
      claim_admin_invitation: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_provider_email: {
        Args: { _kind: string; _user_id: string }
        Returns: {
          attempt: number
          token: string
        }[]
      }
      claim_provider_submission_email: {
        Args: { _user_id: string }
        Returns: number
      }
      consume_ai_request: { Args: { _reservations: Json }; Returns: boolean }
      consume_launch_waitlist_attempt: {
        Args: { _key: string; _limit: number; _window_start: string }
        Returns: boolean
      }
      customer_booking_launch_allowed:
        | {
            Args: { _category_slug: string; _service_address: string }
            Returns: boolean
          }
        | {
            Args: {
              _category_slug: string
              _service_address: string
              _service_slug: string
            }
            Returns: boolean
          }
      extract_service_zip: { Args: { _address: string }; Returns: string }
      get_my_provider_profile: {
        Args: Record<PropertyKey, never>
        Returns: {
          accepting_bookings: boolean
          availability: string | null
          bio: string | null
          business_name: string
          created_at: string
          default_duration_minutes: number
          id: string
          interest_claimed_at: string | null
          phone: string | null
          service_area: string | null
          service_category: string | null
          service_radius_miles: number | null
          service_zip: string | null
          starting_price: number | null
          travel_buffer_minutes: number
          updated_at: string
          user_id: string
          verification_status: Database["public"]["Enums"]["verification_status"]
        }[]
        SetofOptions: {
          from: "*"
          to: "provider_profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["staff_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      proconnect_sync_leads: { Args: Record<PropertyKey, never>; Returns: Json }
      provider_busy_intervals: {
        Args: { _from: string; _provider_id: string; _to: string }
        Returns: {
          ends_at: string
          starts_at: string
        }[]
      }
      replace_provider_availability: {
        Args: { _hours: Json }
        Returns: undefined
      }
      save_my_provider_setup: { Args: { _data: Json }; Returns: undefined }
      save_provider_setup_for_user: {
        Args: { _data: Json; _user_id: string }
        Returns: undefined
      }
      service_zone_for_zip: { Args: { _zip: string }; Returns: string }
      submit_early_access_entry: {
        Args: {
          _city: string
          _email: string
          _full_name: string
          _location: string
          _service_interest: string
          _source: string
          _state: string
          _zip: string
        }
        Returns: {
          created_at: string
          id: string
          is_new: boolean
        }[]
      }
      submit_my_provider_setup: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      submit_subscriber: {
        Args: { _email: string; _source: string; _verified: boolean }
        Returns: {
          outcome: string
          subscriber_id: string
          token: string
        }[]
      }
      super_admin_invite_admin: {
        Args: { _email: string; _name: string }
        Returns: string
      }
      super_admin_list_admins: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          is_super: boolean
          since: string
          user_id: string
        }[]
      }
      super_admin_remove_admin: {
        Args: { _user_id: string }
        Returns: undefined
      }
      super_admin_revoke_invitation: {
        Args: { _id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "customer" | "provider"
      booking_status:
        | "pending"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
      job_document_kind:
        | "before_photo"
        | "after_photo"
        | "receipt"
        | "warranty"
        | "other"
      job_status:
        | "diagnosed"
        | "quotes_requested"
        | "booked"
        | "in_progress"
        | "needs_verification"
        | "completed"
        | "cancelled"
        | "pending_match"
      payment_status:
        | "unpaid"
        | "method_saved"
        | "authorized"
        | "captured"
        | "partially_refunded"
        | "refunded"
        | "failed"
        | "canceled"
      quote_status: "pending" | "accepted" | "declined" | "withdrawn"
      staff_role: "admin"
      verification_result:
        | "not_started"
        | "pending"
        | "appears_completed"
        | "needs_manual_review"
        | "unable_to_verify"
      verification_status: "unverified" | "pending" | "verified"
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
    Enums: {
      app_role: ["customer", "provider"],
      booking_status: [
        "pending",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
      ],
      job_document_kind: [
        "before_photo",
        "after_photo",
        "receipt",
        "warranty",
        "other",
      ],
      job_status: [
        "diagnosed",
        "quotes_requested",
        "booked",
        "in_progress",
        "needs_verification",
        "completed",
        "cancelled",
        "pending_match",
      ],
      payment_status: [
        "unpaid",
        "method_saved",
        "authorized",
        "captured",
        "partially_refunded",
        "refunded",
        "failed",
        "canceled",
      ],
      quote_status: ["pending", "accepted", "declined", "withdrawn"],
      staff_role: ["admin"],
      verification_result: [
        "not_started",
        "pending",
        "appears_completed",
        "needs_manual_review",
        "unable_to_verify",
      ],
      verification_status: ["unverified", "pending", "verified"],
    },
  },
} as const
