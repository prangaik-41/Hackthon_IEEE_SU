import type { Criterion, EventSettings, ProcessStep, Round, TimelineEvent } from "./types";

/** Fallback used only when the database is unreachable or not yet configured. */
export const DEFAULT_SETTINGS: EventSettings = {
  id: 1,
  event_title: "IEEE INNOVATE 2026",
  event_subtitle: "Section-Level Project Exhibition & Innovation Pitch",
  tagline: "From Ideas to Engineering Impact.",
  event_description:
    "An innovation-driven platform that brings together student innovators to present their engineering projects, demonstrate practical solutions and pitch technologies with the potential to create meaningful real-world impact.",
  organizer: "IEEE Student Branch, Sanjivani University",
  affiliation: "IEEE Region 10",
  about_text: null,
  eligibility_text: null,
  rules_text: null,
  prizes_text: null,
  edition_year: 2026,
  team_id_prefix: "IEEE-PEIP",
  submission_id_prefix: "PEIP-SUB",
  certificate_id_prefix: "PEIP-CERT",
  team_size: 4,
  event_date: null,
  event_end_date: null,
  venue: null,
  registration_open: false,
  registration_opens_at: null,
  registration_closes_at: null,
  member_change_deadline: null,
  verification_deadline: null,
  project_submission_deadline: null,
  require_institutional_verification: true,
  leader_only_project_submission: true,
  require_team_approval_for_project: false,
  allow_resubmission: true,
  required_project_files: ["abstract", "presentation"],
  invitation_expiry_days: 7,
  max_id_document_mb: 5,
  max_project_file_mb: 25,
  allowed_id_mime_types: ["application/pdf", "image/jpeg", "image/png"],
  allowed_project_mime_types: [],
  results_published: false,
  jury_can_view_team_details: false,
  jury_can_view_other_scores: false,
  tie_break_criteria: [],
  contact_email: null,
  contact_phone: null,
  contact_address: null,
  social_links: {
    linkedin: "https://www.linkedin.com/company/sanjivani-ieee/",
    instagram: "https://www.instagram.com/ieee_sanjivani_university/",
  },
  signatory_name: null,
  signatory_title: null,
  current_stage: 0,
  student_contacts: [
    {
      name: "Sakshi Rothe",
      role: "Student Member",
      email: "sakshi.rothe24@sanjivani.edu.in",
      phone: "+91 84219 24276"
    },
    {
      name: "Swaraj Thanekar",
      role: "Student Member",
      email: "swaraj.thanekar24@sanjivani.edu.in",
      phone: "+91 78219 09596"
    },
    {
      name: "Kalyani Kadam",
      role: "Student Member",
      email: null,
      phone: "+91 80803 37913"
    },
    {
      name: "Niranjan Kadam",
      role: "Student Member",
      email: null,
      phone: "+91 77099 71811"
    },
    {
      name: "Pranav Gaikwad",
      role: "Student Member",
      email: null,
      phone: "+91 75176 94847"
    }
  ],
  updated_at: new Date(0).toISOString(),
};

export const DEFAULT_ROUNDS: Round[] = [
  { id: "r1", round_no: 1, mode: "online", venue: "Online", name: "Round 1 — Online Round", description: "The first round is conducted online. Details and instructions are announced by the organizing committee.", sort_order: 1, starts_at: null, ends_at: null, is_active: true },
  { id: "r2", round_no: 2, mode: "submission", venue: "Online submission", name: "Round 2 — PPT Submission", description: "Teams submit their project presentation (PPT / PDF) with project details for jury evaluation and shortlisting.", sort_order: 2, starts_at: null, ends_at: null, is_active: true },
  { id: "r3", round_no: 3, mode: "offline", venue: "Sanjivani University", name: "Round 3 — Offline Exhibition & Innovation Pitch", description: "Shortlisted teams demonstrate their prototypes and pitch to the expert jury in person at Sanjivani University.", sort_order: 3, starts_at: null, ends_at: null, is_active: true },
];

export const SOCIAL = {
  linkedin: "https://www.linkedin.com/company/sanjivani-ieee/",
  instagram: "https://www.instagram.com/ieee_sanjivani_university/",
};

const STEP_ROWS: [string, string, string][] = [
  ["Create Your Account", "Sign up with your institutional email address and verify it.", "UserPlus"],
  ["Build Your Four-Member Team", "The Team Leader creates the team and invites exactly three members.", "Users"],
  ["Complete Individual Verification", "Every innovator verifies their email and uploads institutional proof.", "ShieldCheck"],
  ["Register Your Project", "Describe the problem, your solution and the technology behind it.", "ClipboardList"],
  ["Round 1 — Online Round", "The first competition round is conducted online.", "Globe2"],
  ["Round 2 — PPT Submission", "Submit your project presentation and documents for jury evaluation.", "Presentation"],
  ["Shortlisting", "The jury evaluates submissions and shortlists teams for the offline round.", "ListChecks"],
  ["Round 3 — Offline Exhibition & Pitch", "Shortlisted teams demonstrate prototypes and pitch live at Sanjivani University.", "Building2"],
  ["Results Announcement", "Official results are published on the platform.", "Trophy"],
];
export const DEFAULT_STEPS: ProcessStep[] = STEP_ROWS.map(([title, description, icon], i) => ({ id: `s${i + 1}`, step_no: i + 1, title, description, icon, is_active: true }));

const TIMELINE_ROWS: [string, string, string][] = [
  ["registration_opening", "Registration Opens", "Team registration and invitations begin."],
  ["registration_closing", "Registration Closes", "Last date to complete four-member team registration."],
  ["verification_deadline", "Verification Deadline", "All four members must complete individual verification."],
  ["round1_online", "Round 1 — Online Round", "The online round for verified teams."],
  ["submission_deadline", "Round 2 — PPT Submission Deadline", "Last date to submit the project presentation and documents."],
  ["shortlist", "Shortlist Announcement", "Teams qualifying for the offline round are announced."],
  ["final_exhibition", "Round 3 — Offline Exhibition & Innovation Pitch", "Shortlisted teams present at Sanjivani University."],
  ["winners", "Winner Announcement", "Official results are published."],
];
export const DEFAULT_TIMELINE: TimelineEvent[] = TIMELINE_ROWS.map(([key, title, description], i) => ({ id: key, key, title, description, starts_at: null, ends_at: null, sort_order: i + 1, is_active: true }));

const CRITERIA_ROWS: [string, number][] = [
  ["Innovation and Originality", 20], ["Problem Identification", 15], ["Technical Implementation", 20], ["Feasibility", 15],
  ["Practical Impact", 10], ["Scalability", 10], ["Presentation and Pitch", 10],
];
export const DEFAULT_CRITERIA: Criterion[] = CRITERIA_ROWS.map(([name, weight], i) => ({ id: `c${i + 1}`, round_id: null, name, description: null, weight, max_score: 10, sort_order: i + 1, is_active: true }));
