// Field definitions shared by the generic admin content editor (UI) and its server action (validation).
export type FieldType = "text" | "textarea" | "int" | "number" | "bool" | "datetime" | "date" | "list" | "select" | "uuid";
export type FieldDef = { name: string; label: string; type: FieldType; required?: boolean; options?: { value: string; label: string }[]; hint?: string; wide?: boolean };
export type TableDef = { table: string; title: string; order: string; labelField: string; fields: FieldDef[] };

const ANNOUNCEMENT_CATEGORIES = ["general", "registration", "deadline", "verification", "shortlisting", "final_round", "results"].map((v) => ({ value: v, label: v.replace("_", " ") }));
const AUDIENCES = [
  { value: "public", label: "Public (everyone)" }, { value: "participants", label: "Team participants" },
  { value: "leaders", label: "Team leaders" }, { value: "jury", label: "Jury" }, { value: "staff", label: "Organizing staff" },
];

export const CONTENT_TABLES: Record<string, TableDef> = {
  competition_categories: {
    table: "competition_categories", title: "Competition domains", order: "sort_order", labelField: "title",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "slug", label: "URL slug", type: "text", required: true, hint: "lowercase-with-hyphens" },
      { name: "icon", label: "Icon", type: "select", required: true, options: ["Sprout", "HeartPulse", "Building2", "Leaf", "GraduationCap", "Zap", "Sun", "Bot", "Droplets", "Recycle", "ShieldCheck", "Landmark", "Lightbulb", "Cpu", "BrainCircuit", "CircuitBoard", "Factory", "Car", "Satellite", "Battery", "Wifi", "Code2", "Globe2", "Microscope", "Wrench"].map((v) => ({ value: v, label: v })) },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "description", label: "Description", type: "textarea", required: true, wide: true },
      { name: "eligibility", label: "Eligibility requirements", type: "textarea", wide: true },
      { name: "project_requirements", label: "Project requirements", type: "textarea", wide: true },
      { name: "submission_requirements", label: "Submission requirements", type: "textarea", wide: true },
      { name: "evaluation_notes", label: "Evaluation criteria notes", type: "textarea", wide: true },
      { name: "image_url", label: "Image URL (https)", type: "text", wide: true },
      { name: "is_active", label: "Active (visible to participants)", type: "bool" },
    ],
  },
  timeline_events: {
    table: "timeline_events", title: "Timeline", order: "sort_order", labelField: "title",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "starts_at", label: "Date / start (IST)", type: "datetime", hint: "Leave empty to show 'To be announced' (or the matching deadline from Event settings)." },
      { name: "ends_at", label: "End (IST)", type: "datetime" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "is_active", label: "Visible", type: "bool" },
    ],
  },
  process_steps: {
    table: "process_steps", title: "Competition process", order: "step_no", labelField: "title",
    fields: [
      { name: "step_no", label: "Step number", type: "int", required: true },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "icon", label: "Icon", type: "select", options: ["UserPlus", "Users", "ShieldCheck", "ClipboardList", "Upload", "Scale", "ListChecks", "Presentation", "Trophy", "Rocket", "Award", "CalendarDays"].map((v) => ({ value: v, label: v })) },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "is_active", label: "Visible", type: "bool" },
    ],
  },
  faqs: {
    table: "faqs", title: "FAQs", order: "sort_order", labelField: "question",
    fields: [
      { name: "question", label: "Question", type: "text", required: true, wide: true },
      { name: "answer", label: "Answer", type: "textarea", required: true, wide: true },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "is_active", label: "Visible", type: "bool" },
    ],
  },
  competition_rounds: {
    table: "competition_rounds", title: "Competition rounds", order: "sort_order", labelField: "name",
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "round_no", label: "Round number", type: "int", required: true },
      { name: "mode", label: "Mode", type: "select", required: true, options: [{ value: "registration", label: "Registration" }, { value: "online", label: "Online" }, { value: "submission", label: "Submission (PPT)" }, { value: "offline", label: "Offline (on campus)" }] },
      { name: "venue", label: "Venue / platform", type: "text" },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "starts_at", label: "Starts (IST)", type: "datetime" },
      { name: "ends_at", label: "Ends (IST)", type: "datetime" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "is_active", label: "Active", type: "bool" },
    ],
  },
  evaluation_criteria: {
    table: "evaluation_criteria", title: "Evaluation criteria", order: "sort_order", labelField: "name",
    fields: [
      { name: "name", label: "Criterion", type: "text", required: true },
      { name: "weight", label: "Weight (%)", type: "number", required: true, hint: "Relative weight; totals are normalised automatically." },
      { name: "max_score", label: "Maximum score", type: "number", required: true },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "round_id", label: "Round", type: "uuid", hint: "Empty = applies to all rounds" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "is_active", label: "Active", type: "bool" },
    ],
  },
  past_events: {
    table: "past_events", title: "Previous events", order: "sort_order", labelField: "title",
    fields: [
      { name: "title", label: "Event title", type: "text", required: true, wide: true },
      { name: "slug", label: "URL slug", type: "text", required: true, hint: "lowercase-with-hyphens" },
      { name: "sort_order", label: "Order", type: "int" },
      { name: "event_date", label: "Event date", type: "date" },
      { name: "date_label", label: "Date label", type: "text", hint: "Shown instead of the date, e.g. 'July 2026'" },
      { name: "category", label: "Category", type: "text", hint: "e.g. Expert Talk, Competition, Celebration" },
      { name: "mode", label: "Mode", type: "select", options: [{ value: "Offline", label: "Offline" }, { value: "Online", label: "Online" }, { value: "Hybrid", label: "Hybrid" }] },
      { name: "venue", label: "Venue", type: "text", wide: true },
      { name: "summary", label: "Summary", type: "textarea", required: true, wide: true },
      { name: "highlights", label: "Highlights (one per line)", type: "textarea", wide: true },
      { name: "guests", label: "Guests & dignitaries", type: "textarea", wide: true },
      { name: "cover_image", label: "Cover image URL or /events/… path", type: "text", wide: true },
      { name: "gallery", label: "Gallery images (comma-separated URLs or /events/… paths)", type: "list", wide: true },
      { name: "source_url", label: "LinkedIn / Instagram post URL", type: "text", wide: true },
      { name: "is_featured", label: "Featured in homepage slider", type: "bool" },
      { name: "is_active", label: "Visible", type: "bool" },
    ],
  },
  announcements: {
    table: "announcements", title: "Announcements", order: "publish_at", labelField: "title",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "category", label: "Type", type: "select", required: true, options: ANNOUNCEMENT_CATEGORIES },
      { name: "audience", label: "Audience", type: "select", required: true, options: AUDIENCES },
      { name: "publish_at", label: "Publish at (IST)", type: "datetime", hint: "Future time = scheduled publishing." },
      { name: "body", label: "Message", type: "textarea", required: true, wide: true },
      { name: "is_published", label: "Published", type: "bool" },
      { name: "pinned", label: "Pinned", type: "bool" },
      { name: "send_email", label: "Also email the audience (once, at publish time)", type: "bool" },
    ],
  },
};
