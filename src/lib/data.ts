import "server-only";
import { cache } from "react";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./env";
import { DEFAULT_CRITERIA, DEFAULT_DOMAINS, DEFAULT_ROUNDS, DEFAULT_SETTINGS, DEFAULT_STEPS, DEFAULT_TIMELINE } from "./defaults";
import { FALLBACK_EVENTS } from "@/content/past-events";
import type {
  Announcement, Category, Criterion, EventSettings, Faq, Invitation, ProcessStep, Profile, Project,
  PastEvent, ProjectFile, Round, Team, TeamMemberView, TimelineEvent, Verification, Eligibility,
} from "./types";

export const getSettings = cache(async (): Promise<EventSettings> => {
  if (!isSupabaseConfigured()) return DEFAULT_SETTINGS;
  const supabase = await createClient();
  const { data } = await supabase.from("event_settings").select("*").eq("id", 1).maybeSingle();
  return (data as EventSettings) ?? DEFAULT_SETTINGS;
});

export const getCategories = cache(async (includeInactive = false): Promise<Category[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_DOMAINS;
  const supabase = await createClient();
  let q = supabase.from("competition_categories").select("*").order("sort_order").order("title");
  if (!includeInactive) q = q.eq("is_active", true);
  const { data } = await q;
  return (data as Category[]) ?? [];
});

export const getTimeline = cache(async (): Promise<TimelineEvent[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_TIMELINE;
  const supabase = await createClient();
  const { data } = await supabase.from("timeline_events").select("*").eq("is_active", true).order("sort_order");
  return (data as TimelineEvent[]) ?? [];
});

export const getProcessSteps = cache(async (): Promise<ProcessStep[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_STEPS;
  const supabase = await createClient();
  const { data } = await supabase.from("process_steps").select("*").eq("is_active", true).order("step_no");
  return (data as ProcessStep[]) ?? [];
});

export const getFaqs = cache(async (): Promise<Faq[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("faqs").select("*").eq("is_active", true).order("sort_order");
  return (data as Faq[]) ?? [];
});

export const getCriteria = cache(async (): Promise<Criterion[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_CRITERIA;
  const supabase = await createClient();
  const { data } = await supabase.from("evaluation_criteria").select("*").eq("is_active", true).order("sort_order");
  return (data as Criterion[]) ?? [];
});

export const getRounds = cache(async (): Promise<Round[]> => {
  if (!isSupabaseConfigured()) return DEFAULT_ROUNDS;
  const supabase = await createClient();
  const { data } = await supabase.from("competition_rounds").select("*").order("sort_order");
  return (data as Round[]) ?? [];
});

export const getPastEvents = cache(async (): Promise<PastEvent[]> => {
  if (!isSupabaseConfigured()) return FALLBACK_EVENTS;
  const supabase = await createClient();
  const { data, error } = await supabase.from("past_events").select("*").eq("is_active", true).order("sort_order").order("event_date", { ascending: false });
  if (error) return FALLBACK_EVENTS;
  return (data as PastEvent[]) ?? [];
});

export const getVisibleAnnouncements = cache(async (limit = 20): Promise<Announcement[]> => {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcements")
    .select("*")
    .eq("is_published", true)
    .lte("publish_at", new Date().toISOString())
    .order("pinned", { ascending: false })
    .order("publish_at", { ascending: false })
    .limit(limit);
  return (data as Announcement[]) ?? [];
});

export const INVITATION_COLUMNS =
  "id, team_id, slot, full_name, email, mobile, college, department, academic_year, student_id, linkedin_url, status, expires_at, sent_count, last_sent_at, responded_at, response_note, created_at";

export async function loadTeamMembers(teamId: string): Promise<TeamMemberView[]> {
  const supabase = await createClient();
  const { data: members } = await supabase.from("team_members").select("user_id, role, slot, joined_at").eq("team_id", teamId).order("slot");
  const ids = (members ?? []).map((m) => m.user_id);
  if (!ids.length) return [];
  const [{ data: users }, { data: profiles }, { data: verifs }] = await Promise.all([
    supabase.from("users").select("id, email").in("id", ids),
    supabase.from("participant_profiles").select("*").in("user_id", ids),
    supabase.from("participant_verifications").select("*").in("user_id", ids),
  ]);
  return (members ?? []).map((m) => ({
    ...(m as { user_id: string; role: "leader" | "member"; slot: number; joined_at: string }),
    email: users?.find((u) => u.id === m.user_id)?.email ?? "",
    profile: (profiles?.find((p) => p.user_id === m.user_id) as Profile) ?? null,
    verification: (verifs?.find((v) => v.user_id === m.user_id) as Verification) ?? null,
  }));
}

export interface TeamContext {
  team: Team;
  role: "leader" | "member";
  members: TeamMemberView[];
  invitations: Invitation[];
  project: Project | null;
  files: ProjectFile[];
  eligibility: Eligibility | null;
  categoryTitle: string | null;
}

export const getMyTeamContext = cache(async (userId: string): Promise<TeamContext | null> => {
  const supabase = await createClient();
  const { data: membership } = await supabase.from("team_members").select("team_id, role").eq("user_id", userId).maybeSingle();
  if (!membership) return null;
  const teamId = membership.team_id as string;
  const [{ data: team }, members, { data: invitations }, { data: project }, { data: eligibility }] = await Promise.all([
    supabase.from("teams").select("*, category:competition_categories(title)").eq("id", teamId).single(),
    loadTeamMembers(teamId),
    supabase.from("team_invitations").select(INVITATION_COLUMNS).eq("team_id", teamId).order("created_at", { ascending: false }),
    supabase.from("projects").select("*").eq("team_id", teamId).maybeSingle(),
    supabase.rpc("team_eligibility", { p_team: teamId }),
  ]);
  if (!team) return null;
  let files: ProjectFile[] = [];
  if (project) {
    const { data } = await supabase.from("project_files").select("*").eq("project_id", project.id).order("created_at");
    files = (data as ProjectFile[]) ?? [];
  }
  const { category, ...teamRow } = team as Team & { category: { title: string } | null };
  return {
    team: teamRow as Team,
    role: membership.role as "leader" | "member",
    members,
    invitations: (invitations as Invitation[]) ?? [],
    project: (project as Project) ?? null,
    files,
    eligibility: (eligibility as Eligibility) ?? null,
    categoryTitle: category?.title ?? null,
  };
});

export async function getMyVerification(userId: string) {
  const supabase = await createClient();
  const [{ data: verification }, { data: documents }, { data: profile }] = await Promise.all([
    supabase.from("participant_verifications").select("*").eq("user_id", userId).maybeSingle(),
    supabase.from("verification_documents").select("*").eq("user_id", userId).order("uploaded_at", { ascending: false }),
    supabase.from("participant_profiles").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  return {
    verification: verification as Verification | null,
    documents: (documents ?? []) as {
      id: string; file_name: string; mime_type: string; size_bytes: number; status: string; document_type: string;
      uploaded_at: string; reviewed_at: string | null; review_reason: string | null; storage_path: string;
    }[],
    profile: profile as Profile | null,
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null);
  return count ?? 0;
}

export function registrationState(s: EventSettings): { open: boolean; label: string } {
  const now = Date.now();
  if (!s.registration_open) return { open: false, label: s.registration_opens_at ? "Registration opens soon" : "Registration not yet open" };
  if (s.registration_opens_at && now < new Date(s.registration_opens_at).getTime()) return { open: false, label: "Registration opens soon" };
  if (s.registration_closes_at && now >= new Date(s.registration_closes_at).getTime()) return { open: false, label: "Registration closed" };
  return { open: true, label: "Registration open" };
}
