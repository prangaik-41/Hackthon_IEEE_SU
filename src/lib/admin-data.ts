import "server-only";
import { createClient } from "./supabase/server";

export type AdminStats = {
  total_users: number; total_teams: number; accepted_invitations: number; pending_invitations: number;
  verified_participants: number; team_participants: number; pending_verifications: number; fully_verified_teams: number;
  approved_teams: number; incomplete_teams: number; projects_submitted: number; projects_pending_evaluation: number;
  shortlisted_teams: number; assignments_total: number; evaluations_submitted: number;
  teams_by_status: Record<string, number>; teams_by_category: { name: string; value: number }[];
  participants_by_department: { name: string; value: number }[]; verification_breakdown: Record<string, number>;
  submissions_by_day: { date: string; value: number }[]; registrations_by_day: { date: string; value: number }[];
};

export async function getAdminStats(): Promise<AdminStats | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) return null;
  return data as AdminStats;
}
