import type { Category, Criterion, EventSettings, ProcessStep, Round, TimelineEvent } from "./types";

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
  min_team_size: 2,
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
  ["Build Your Team (2–4 Members)", "The Team Leader creates the team and invites one to three members.", "Users"],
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
  ["registration_closing", "Registration Closes", "Last date to complete team registration (2–4 members)."],
  ["verification_deadline", "Verification Deadline", "Every team member must complete individual verification."],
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

/** Competition domains (fallback when the database is unavailable; live list: Admin -> Domains). */
export const DEFAULT_DOMAINS: Category[] = [
  { id: "agriculture-agritech", slug: "agriculture-agritech", title: "Agriculture & AgriTech", description: "Technology for productive, resilient and sustainable farming \u2014 precision agriculture, crop and soil monitoring, smart irrigation and farm automation.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Sprout", image_url: null, is_active: true, sort_order: 1 },
  { id: "healthcare-medtech", slug: "healthcare-medtech", title: "Healthcare & MedTech", description: "Solutions for diagnosis, patient monitoring, assistive devices, telemedicine and accessible, affordable healthcare.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "HeartPulse", image_url: null, is_active: true, sort_order: 2 },
  { id: "smart-cities-infrastructure", slug: "smart-cities-infrastructure", title: "Smart Cities & Infrastructure", description: "Smarter mobility, traffic, buildings, utilities and resilient urban infrastructure for growing cities.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Building2", image_url: null, is_active: true, sort_order: 3 },
  { id: "environment-sustainability", slug: "environment-sustainability", title: "Environment & Sustainability", description: "Pollution monitoring, climate action, conservation and solutions that make sustainable living practical.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Leaf", image_url: null, is_active: true, sort_order: 4 },
  { id: "education-edtech", slug: "education-edtech", title: "Education & EdTech", description: "Tools and platforms that make learning more accessible, engaging, personalised and inclusive.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "GraduationCap", image_url: null, is_active: true, sort_order: 5 },
  { id: "energy-renewables", slug: "energy-renewables", title: "Energy & Renewable Resources", description: "Renewable generation, energy storage, efficiency and smart-grid solutions for a clean energy future.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Zap", image_url: null, is_active: true, sort_order: 6 },
  { id: "robotics-automation", slug: "robotics-automation", title: "Robotics & Automation", description: "Robots, drones, intelligent automation and control systems for industry, services and everyday life.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Bot", image_url: null, is_active: true, sort_order: 7 },
  { id: "water-resource-management", slug: "water-resource-management", title: "Water Resource Management", description: "Water quality, conservation, distribution, rain-water harvesting and flood and drought management.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Droplets", image_url: null, is_active: true, sort_order: 8 },
  { id: "waste-management", slug: "waste-management", title: "Waste Management", description: "Collection, segregation, recycling, e-waste handling and circular-economy solutions.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Recycle", image_url: null, is_active: true, sort_order: 9 },
  { id: "safety-security", slug: "safety-security", title: "Safety & Security", description: "Personal safety, disaster response, cybersecurity and technologies that keep communities secure.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "ShieldCheck", image_url: null, is_active: true, sort_order: 10 },
  { id: "governance-public-services", slug: "governance-public-services", title: "Governance & Public Services", description: "Digital public services, transparency, civic engagement and better citizen-facing systems.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Landmark", image_url: null, is_active: true, sort_order: 11 },
  { id: "open-innovation", slug: "open-innovation", title: "Open Innovation", description: "Impactful engineering ideas that do not fit a single domain \u2014 bring any problem worth solving.", eligibility: null, project_requirements: null, submission_requirements: null, evaluation_notes: null, icon: "Lightbulb", image_url: null, is_active: true, sort_order: 12 },
];
