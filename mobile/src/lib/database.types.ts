
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "concern_photos": {
                  Row: {
                    "concern_id": string,"id": string,"location": unknown,"position": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "concern_id": string,"id"?: string,"location": unknown,"position": number,"storage_path": string
                  }
                  Update: {
                    "concern_id"?: string,"id"?: string,"location"?: unknown,"position"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "concern_photos_concern_id_fkey"
      columns: ["concern_id"]
isOneToOne: false
      referencedRelation: "concerns"
      referencedColumns: ["id"]
    }
                  ]
                },"concerns": {
                  Row: {
                    "custom_label": string | null,"damage_rating": number | null,"description": string | null,"id": string,"location": unknown,"location_source": Database["public"]['Enums']["value_source"],"observed_at": string,"observed_at_source": Database["public"]['Enums']["value_source"],"position": number,"report_id": string,"type": Database["public"]['Enums']["concern_type"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "custom_label"?: string | null,"damage_rating"?: number | null,"description"?: string | null,"id"?: string,"location": unknown,"location_source": Database["public"]['Enums']["value_source"],"observed_at": string,"observed_at_source": Database["public"]['Enums']["value_source"],"position": number,"report_id": string,"type"?: Database["public"]['Enums']["concern_type"] | null
                  }
                  Update: {
                    "custom_label"?: string | null,"damage_rating"?: number | null,"description"?: string | null,"id"?: string,"location"?: unknown,"location_source"?: Database["public"]['Enums']["value_source"],"observed_at"?: string,"observed_at_source"?: Database["public"]['Enums']["value_source"],"position"?: number,"report_id"?: string,"type"?: Database["public"]['Enums']["concern_type"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "concerns_report_id_fkey"
      columns: ["report_id"]
isOneToOne: false
      referencedRelation: "reports"
      referencedColumns: ["id"]
    }
                  ]
                },"nws_alert_zones": {
                  Row: {
                    "alert_id": string,"zone_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id": string,"zone_id": string
                  }
                  Update: {
                    "alert_id"?: string,"zone_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "nws_alert_zones_alert_id_fkey"
      columns: ["alert_id"]
isOneToOne: false
      referencedRelation: "nws_alerts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "nws_alert_zones_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "nws_zones"
      referencedColumns: ["id"]
    }
                  ]
                },"nws_alerts": {
                  Row: {
                    "active": boolean,"area": string | null,"area_desc": string | null,"description": string | null,"effective": string | null,"ends": string | null,"event": string,"event_key": string | null,"expires": string | null,"geometry": unknown,"id": string,"ingested_at": string,"instruction": string | null,"message_type": string,"onset": string | null,"properties": NonNullable<Json>,"references": NonNullable<Json>,"sent": string,"severity": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"area"?: string | null,"area_desc"?: string | null,"description"?: string | null,"effective"?: string | null,"ends"?: string | null,"event": string,"event_key"?: string | null,"expires"?: string | null,"geometry"?: unknown,"id": string,"ingested_at"?: string,"instruction"?: string | null,"message_type": string,"onset"?: string | null,"properties"?: NonNullable<Json>,"references"?: NonNullable<Json>,"sent": string,"severity": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"area"?: string | null,"area_desc"?: string | null,"description"?: string | null,"effective"?: string | null,"ends"?: string | null,"event"?: string,"event_key"?: string | null,"expires"?: string | null,"geometry"?: unknown,"id"?: string,"ingested_at"?: string,"instruction"?: string | null,"message_type"?: string,"onset"?: string | null,"properties"?: NonNullable<Json>,"references"?: NonNullable<Json>,"sent"?: string,"severity"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"nws_zones": {
                  Row: {
                    "geometry": unknown,"id": string,"name": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "geometry": unknown,"id": string,"name"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "geometry"?: unknown,"id"?: string,"name"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"first_name": string,"id": string,"last_name": string | null,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"first_name": string,"id": string,"last_name"?: string | null,"username": string
                  }
                  Update: {
                    "created_at"?: string,"first_name"?: string,"id"?: string,"last_name"?: string | null,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"read_alerts": {
                  Row: {
                    "alert_id": string,"read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_id": string,"read_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "alert_id"?: string,"read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "read_alerts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "created_at": string,"disaster_type": Database["public"]['Enums']["disaster_type"],"id": string,"kind": Database["public"]['Enums']["report_kind"],"location": unknown,"place_name": string | null,"user_id": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"disaster_type": Database["public"]['Enums']["disaster_type"],"id"?: string,"kind": Database["public"]['Enums']["report_kind"],"location": unknown,"place_name"?: string | null,"user_id": string,"username": string
                  }
                  Update: {
                    "created_at"?: string,"disaster_type"?: Database["public"]['Enums']["disaster_type"],"id"?: string,"kind"?: Database["public"]['Enums']["report_kind"],"location"?: unknown,"place_name"?: string | null,"user_id"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "email_for_username":
{ Args: { "name": string }; Returns: string
                           },
"feed_reports":
{ Args: { "before"?: string,"lat": number,"lng": number,"page_size"?: number,"radius_m": number }; Returns: {
              "concerns": Json,"created_at": string,"disaster_type": Database["public"]['Enums']["disaster_type"],"id": string,"kind": Database["public"]['Enums']["report_kind"],"latitude": number,"longitude": number,"place_name": string,"user_id": string,"username": string
            }[]
                           },
"is_username_available":
{ Args: { "name": string }; Returns: boolean
                           },
"submit_report":
{ Args: { "payload": Json }; Returns: string
                           },
"sync_nws_alerts":
{ Args: { "features": Json,"poll_area": string }; Returns: Json
                           }
          }
          Enums: {
            "concern_type": "high_waterline"|"standing_water"|"impassable_roadway"|"building_water_damage"|"infrastructure_damage"|"crop_damage"|"power_utility_damage"|"submerged_vehicle"|"other","disaster_type": "flooding"|"earthquake"|"forest_fire","report_kind": "during"|"post","value_source": "photo"|"current"|"edited"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "concern_type": ["high_waterline", "standing_water", "impassable_roadway", "building_water_damage", "infrastructure_damage", "crop_damage", "power_utility_damage", "submerged_vehicle", "other"],"disaster_type": ["flooding", "earthquake", "forest_fire"],"report_kind": ["during", "post"],"value_source": ["photo", "current", "edited"]
          }
        }
} as const
