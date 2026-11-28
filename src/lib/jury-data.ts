import "server-only";
import { createClient } from "./supabase/server";

export type JuryAssignmentRow = {
  id: string; project_id: string; round_id: string; assigned_at: string;
  project: { id: string; title: string; submission_code: string | null; category_id: string | null; team: { team_code: string } | null } | null;
  round: { name: string } | null;
  evaluations: { id: string; status: string; weighted_score: number | null; has_conflict: boolean; submitted_at: string | null; updated_at: string }[] | { id: string; status: string; weighted_score: number | null; has_conflict: boolean; submitted_at: string | null; updated_at: string } | null;
};

export async function getMyAssignments(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("jury_assignments")
    .select("id, project_id, round_id, assigned_at, project:projects(id, title, submission_code, category_id, team:teams(team_code)), round:competition_rounds(name), evaluations(id, status, weighted_score, has_conflict, submitted_at, updated_at)")
    .eq("jury_user_id", userId)
    .order("assigned_at", { ascending: false });
  return (data ?? []) as unknown as JuryAssignmentRow[];
}

export function evaluationOf(a: JuryAssignmentRow) {
  return Array.isArray(a.evaluations) ? a.evaluations[0] ?? null : a.evaluations;
}
