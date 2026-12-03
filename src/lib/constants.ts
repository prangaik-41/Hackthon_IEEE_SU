import type { CertificateType, DocumentStatus, InstitutionStatus, InvitationStatus, ProjectStatus, TeamStatus, AppRole } from "./types";

export type Tone = "neutral" | "blue" | "cyan" | "green" | "amber" | "red" | "violet" | "orange";

export const TEAM_STATUS: Record<TeamStatus, { label: string; tone: Tone; description: string }> = {
  draft: { label: "Draft", tone: "neutral", description: "Team created. Invite one to three members to continue (teams have 2–4 innovators)." },
  invitation_pending: { label: "Invitation Pending", tone: "amber", description: "Invitations have been sent and await responses." },
  awaiting_member_confirmation: { label: "Awaiting Member Confirmation", tone: "amber", description: "Some members have joined; others still need to accept." },
  verification_pending: { label: "Verification Pending", tone: "blue", description: "All team members joined. Individual verification is in progress." },
  partially_verified: { label: "Partially Verified", tone: "cyan", description: "Some members are fully verified." },
  fully_verified: { label: "Fully Verified", tone: "green", description: "All team members are verified. The leader can submit the registration." },
  registration_submitted: { label: "Registration Submitted", tone: "violet", description: "Awaiting review by the organizing committee." },
  approved: { label: "Approved", tone: "green", description: "Registration approved by the organizers." },
  rejected: { label: "Rejected", tone: "red", description: "Registration was not approved." },
  requires_correction: { label: "Requires Correction", tone: "orange", description: "The organizers requested corrections." },
};

export const INVITATION_STATUS: Record<InvitationStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "amber" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "red" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  superseded: { label: "Joined another team", tone: "neutral" },
};

export const INSTITUTION_STATUS: Record<InstitutionStatus, { label: string; tone: Tone }> = {
  not_submitted: { label: "Not submitted", tone: "neutral" },
  pending: { label: "Under review", tone: "amber" },
  approved: { label: "Verified", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  resubmission_requested: { label: "Resubmission requested", tone: "orange" },
};

export const DOCUMENT_STATUS: Record<DocumentStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending review", tone: "amber" },
  approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
  resubmission_requested: { label: "Resubmission requested", tone: "orange" },
  superseded: { label: "Replaced", tone: "neutral" },
};

export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  submitted: { label: "Submitted", tone: "blue" },
  under_review: { label: "Under Review", tone: "violet" },
  shortlisted: { label: "Shortlisted", tone: "green" },
  not_shortlisted: { label: "Not Shortlisted", tone: "neutral" },
  finalist: { label: "Finalist", tone: "cyan" },
  winner: { label: "Winner", tone: "orange" },
  disqualified: { label: "Disqualified", tone: "red" },
};

export const CERTIFICATE_TYPE: Record<CertificateType, string> = {
  participation: "Certificate of Participation",
  finalist: "Finalist Certificate",
  winner: "Winner Certificate",
  special_recognition: "Special Recognition",
};

export const ROLE_LABEL: Record<AppRole, string> = {
  super_admin: "Super Administrator",
  competition_admin: "Competition Administrator",
  verification_officer: "Verification Officer",
  jury: "Jury / Evaluator",
  participant: "Participant",
};

export const DEVELOPMENT_STAGES: { value: string; label: string }[] = [
  { value: "idea", label: "Idea / Concept" },
  { value: "design", label: "Design" },
  { value: "proof_of_concept", label: "Proof of Concept" },
  { value: "working_prototype", label: "Working Prototype" },
  { value: "pilot", label: "Pilot / Field Testing" },
  { value: "deployed", label: "Deployed" },
];

export const ACADEMIC_YEARS = ["First Year", "Second Year", "Third Year", "Final Year", "Postgraduate", "Doctoral"];

export const FILE_KINDS = {
  abstract: { label: "Project Abstract (PDF)", accept: "application/pdf" },
  report: { label: "Detailed Project Report", accept: "application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  presentation: { label: "Presentation (PPT / PDF)", accept: "application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation" },
  image: { label: "Project Images", accept: "image/jpeg,image/png,image/webp" },
  additional: { label: "Additional Documentation", accept: "application/pdf,application/zip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png" },
} as const;

export const STAFF_ROLES: AppRole[] = ["super_admin", "competition_admin", "verification_officer"];
export const ADMIN_ROLES: AppRole[] = ["super_admin", "competition_admin"];

/** Homepage competition track: index = event_settings.current_stage. */
export const STAGES = ["Round 1 · Registration", "Round 2 · Second Round", "Round 3 · Grand Finale (Offline)", "Results"];
