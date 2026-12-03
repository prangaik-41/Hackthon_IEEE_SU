export type AppRole = "super_admin" | "competition_admin" | "verification_officer" | "jury" | "participant";
export type TeamStatus =
  | "draft" | "invitation_pending" | "awaiting_member_confirmation" | "verification_pending"
  | "partially_verified" | "fully_verified" | "registration_submitted" | "approved" | "rejected" | "requires_correction";
export type InvitationStatus = "pending" | "accepted" | "declined" | "cancelled" | "expired" | "superseded";
export type InstitutionStatus = "not_submitted" | "pending" | "approved" | "rejected" | "resubmission_requested";
export type DocumentStatus = "pending" | "approved" | "rejected" | "resubmission_requested" | "superseded";
export type ProjectStatus =
  | "draft" | "submitted" | "under_review" | "shortlisted" | "not_shortlisted" | "finalist" | "winner" | "disqualified";
export type CertificateType = "participation" | "finalist" | "winner" | "special_recognition";

export interface EventSettings {
  id: number;
  event_title: string;
  event_subtitle: string;
  tagline: string;
  event_description: string;
  organizer: string;
  affiliation: string;
  about_text: string | null;
  eligibility_text: string | null;
  rules_text: string | null;
  prizes_text: string | null;
  edition_year: number;
  team_id_prefix: string;
  submission_id_prefix: string;
  certificate_id_prefix: string;
  /** Maximum team size including the Team Leader (2–4). */
  team_size: number;
  /** Minimum team size including the Team Leader (2–4). */
  min_team_size: number;
  event_date: string | null;
  event_end_date: string | null;
  venue: string | null;
  registration_open: boolean;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  member_change_deadline: string | null;
  verification_deadline: string | null;
  project_submission_deadline: string | null;
  require_institutional_verification: boolean;
  leader_only_project_submission: boolean;
  require_team_approval_for_project: boolean;
  allow_resubmission: boolean;
  required_project_files: string[];
  invitation_expiry_days: number;
  max_id_document_mb: number;
  max_project_file_mb: number;
  allowed_id_mime_types: string[];
  allowed_project_mime_types: string[];
  results_published: boolean;
  jury_can_view_team_details: boolean;
  jury_can_view_other_scores: boolean;
  tie_break_criteria: string[];
  contact_email: string | null;
  contact_phone: string | null;
  contact_address: string | null;
  social_links: Record<string, string>;
  signatory_name: string | null;
  signatory_title: string | null;
  current_stage: number;
  /** Registration fee (one payment per team, by UPI). */
  payment_required: boolean;
  fee_ieee_member: number;
  fee_non_member: number;
  upi_id: string | null;
  upi_payee_name: string | null;
  payment_instructions: string | null;
  student_contacts: StudentContact[];
  updated_at: string;
}

export interface StudentContact {
  name: string;
  role?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface AppUser {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  is_active: boolean;
  email_verified_at: string | null;
  created_at: string;
}

export interface Profile {
  user_id: string;
  full_name: string | null;
  personal_email: string | null;
  mobile: string | null;
  college: string | null;
  department: string | null;
  academic_year: string | null;
  enrollment_no: string | null;
  linkedin_url: string | null;
}

export interface Verification {
  user_id: string;
  email_status: "pending" | "verified";
  email_verified_at: string | null;
  institution_status: InstitutionStatus;
  institution_submitted_at: string | null;
  institution_reviewed_at: string | null;
  institution_review_reason: string | null;
  admin_notes?: string | null;
}

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  eligibility: string | null;
  project_requirements: string | null;
  submission_requirements: string | null;
  evaluation_notes: string | null;
  icon: string;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface Team {
  id: string;
  team_code: string;
  name: string;
  category_id: string | null;
  college: string;
  department: string;
  academic_year: string;
  description: string | null;
  leader_id: string;
  status: TeamStatus;
  registration_submitted_at: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  member_changes_unlocked: boolean;
  is_shortlisted: boolean;
  created_at: string;
}

export interface Invitation {
  id: string;
  team_id: string;
  slot: number;
  full_name: string;
  email: string;
  mobile: string | null;
  college: string | null;
  department: string | null;
  academic_year: string | null;
  student_id: string | null;
  linkedin_url: string | null;
  status: InvitationStatus;
  expires_at: string;
  sent_count: number;
  last_sent_at: string;
  responded_at: string | null;
  response_note: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  team_id: string;
  submission_code: string | null;
  category_id: string | null;
  title: string;
  problem_statement: string | null;
  proposed_solution: string | null;
  abstract: string | null;
  objectives: string | null;
  innovation: string | null;
  methodology: string | null;
  technologies: string[];
  hardware_components: string | null;
  software_components: string | null;
  expected_outcomes: string | null;
  applications: string | null;
  future_scope: string | null;
  development_stage: string | null;
  video_url: string | null;
  github_url: string | null;
  status: ProjectStatus;
  current_version: number;
  first_submitted_at: string | null;
  last_submitted_at: string | null;
  edit_unlocked: boolean;
  is_public: boolean;
  public_summary: string | null;
  status_note: string | null;
  updated_at: string;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  kind: "abstract" | "report" | "presentation" | "image" | "additional";
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
}

export type PaymentStatus = "pending" | "verified" | "rejected";
export type PaymentCategory = "ieee_member" | "non_member";

export interface TeamPayment {
  id: string;
  team_id: string;
  category: PaymentCategory;
  ieee_membership_no: string | null;
  amount: number;
  utr: string;
  payer_name: string;
  proof_path: string;
  proof_file_name: string | null;
  proof_mime: string | null;
  status: PaymentStatus;
  submitted_by: string | null;
  submitted_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
}

export interface Eligibility {
  members: number;
  leaders: number;
  pending_invitations: number;
  emails_verified: number;
  institutions_approved: number;
  institutional_required: boolean;
  min_team_size?: number;
  max_team_size?: number;
  payment_required?: boolean;
  payment_status?: PaymentStatus | "not_paid";
  eligible: boolean;
  issues: string[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: string;
  audience: string;
  is_published: boolean;
  publish_at: string;
  pinned: boolean;
  send_email: boolean;
  emailed_at: string | null;
  created_at: string;
}

export interface Criterion {
  id: string;
  round_id: string | null;
  name: string;
  description: string | null;
  weight: number;
  max_score: number;
  sort_order: number;
  is_active: boolean;
}

export interface Round {
  id: string;
  round_no: number | null;
  mode: "registration" | "online" | "submission" | "offline" | null;
  venue: string | null;
  name: string;
  description: string | null;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

export interface TimelineEvent {
  id: string;
  key: string | null;
  title: string;
  description: string | null;
  starts_at: string | null;
  ends_at: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProcessStep {
  id: string;
  step_no: number;
  title: string;
  description: string | null;
  icon: string;
  is_active: boolean;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_active: boolean;
}

export interface TeamMemberView {
  user_id: string;
  role: "leader" | "member";
  slot: number;
  joined_at: string;
  email: string;
  profile: Profile | null;
  verification: Verification | null;
}

export interface PastEvent {
  id: string;
  slug: string;
  title: string;
  event_date: string | null;
  date_label: string | null;
  category: string | null;
  mode: string | null;
  venue: string | null;
  summary: string;
  highlights: string | null;
  guests: string | null;
  cover_image: string | null;
  gallery: string[];
  source_url: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
}

export type ActionResult<T = unknown> = { ok: true; message?: string; data?: T } | { ok: false; error: string };
