export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      submissions: {
        Row: {
          id: string;
          submission_code: string;
          idempotency_key: string | null;
          participant_name: string;
          email: string;
          phone: string;
          institution: string;
          department: string;
          course: string;
          academic_year: string;
          roll_number: string;
          idea_title: string;
          category: string;
          description: string;
          problem_statement: string;
          proposed_solution: string;
          environmental_impact: string;
          prototype_status: string;
          project_url: string | null;
          originality_declaration: boolean;
          institutional_evaluation_consent: boolean;
          public_showcase_consent: boolean;
          status: "pending" | "approved" | "rejected" | "shortlisted" | "winner";
          featured: boolean;
          internal_notes: string;
          upload_completed: boolean;
          duplicate_hash: string;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["submissions"]["Row"]> & {
          submission_code: string;
          participant_name: string;
          email: string;
          institution: string;
          department: string;
          course: string;
          academic_year: string;
          idea_title: string;
          category: string;
          description: string;
          problem_statement: string;
          proposed_solution: string;
          environmental_impact: string;
          prototype_status: string;
          originality_declaration: boolean;
          institutional_evaluation_consent: boolean;
          duplicate_hash: string;
        };
        Update: Partial<Database["public"]["Tables"]["submissions"]["Row"]>;
        Relationships: [];
      };
      submission_files: {
        Row: {
          id: string;
          submission_id: string;
          original_filename: string;
          storage_path: string;
          file_type: "image" | "pdf" | "ppt";
          mime_type: string;
          file_size: number;
          is_public: boolean;
          upload_status: "pending" | "complete";
          created_at: string;
        };
        Insert: {
          id?: string;
          submission_id: string;
          original_filename: string;
          storage_path: string;
          file_type: "image" | "pdf" | "ppt";
          mime_type: string;
          file_size: number;
          is_public?: boolean;
          upload_status?: "pending" | "complete";
        };
        Update: Partial<Database["public"]["Tables"]["submission_files"]["Row"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          role: "admin" | "judge";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          role: "admin" | "judge";
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      evaluations: {
        Row: {
          id: string;
          submission_id: string;
          judge_id: string;
          practicality_score: number;
          environmental_impact_score: number;
          creativity_score: number;
          presentation_score: number;
          total_score: number;
          remarks: string;
          evaluated_at: string;
        };
        Insert: {
          submission_id: string;
          judge_id: string;
          practicality_score: number;
          environmental_impact_score: number;
          creativity_score: number;
          presentation_score: number;
          remarks?: string;
          evaluated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["evaluations"]["Insert"]>;
        Relationships: [];
      };
      event_settings: {
        Row: {
          id: boolean;
          event_name: string;
          submission_open: boolean;
          submission_deadline: string;
          results_published: boolean;
          public_showcase_enabled: boolean;
          evaluations_locked: boolean;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["event_settings"]["Row"]>;
        Update: Partial<Database["public"]["Tables"]["event_settings"]["Row"]>;
        Relationships: [];
      };
      results: {
        Row: {
          id: string;
          rank: "winner" | "first_runner_up" | "second_runner_up";
          submission_id: string;
          confirmed_by: string;
          confirmed_at: string;
        };
        Insert: {
          rank: "winner" | "first_runner_up" | "second_runner_up";
          submission_id: string;
          confirmed_by: string;
        };
        Update: Partial<Database["public"]["Tables"]["results"]["Row"]>;
        Relationships: [];
      };
      audit_log: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_role: string;
          action: string;
          target_type: string;
          target_id: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          actor_id: string | null;
          actor_role: string;
          action: string;
          target_type: string;
          target_id: string;
          metadata?: Json;
        };
        Update: never;
        Relationships: [];
      };
      rate_limits: {
        Row: {
          key: string;
          count: number;
          reset_at: string;
        };
        Insert: {
          key: string;
          count: number;
          reset_at: string;
        };
        Update: Partial<Database["public"]["Tables"]["rate_limits"]["Row"]>;
        Relationships: [];
      };
    };
    Views: {
      public_showcase_submissions: {
        Row: {
          id: string;
          slug: string;
          submission_code: string;
          idea_title: string;
          category: string;
          description: string;
          problem_statement: string;
          proposed_solution: string;
          environmental_impact: string;
          prototype_status: string;
          project_url: string | null;
          participant_name: string;
          institution: string;
          featured: boolean;
          status: "approved" | "shortlisted" | "winner";
          created_at: string;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
