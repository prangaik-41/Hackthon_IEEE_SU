"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { NOT_CONFIGURED_MESSAGE, isSupabaseConfigured } from "@/lib/env";
import { friendlyError } from "@/lib/errors";
import type { ActionResult } from "@/lib/types";

export type EvaluationInput = {
  assignmentId: string;
  scores: { criterion_id: string; score: string; comment: string }[];
  comments: string;
  coiDeclared: boolean;
  hasConflict: boolean;
  conflictDetails: string;
  submit: boolean;
};

export async function saveEvaluationAction(input: EvaluationInput): Promise<ActionResult<{ status: string; weighted_score?: number }>> {
  if (!isSupabaseConfigured()) return { ok: false, error: NOT_CONFIGURED_MESSAGE };
  const user = await getCurrentUser();
  if (!user || user.account.role !== "jury" || !user.account.is_active) return { ok: false, error: "Jury access required." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_evaluation", {
    p_assignment_id: input.assignmentId,
    p_scores: input.scores.map((s) => ({ criterion_id: s.criterion_id, score: s.score === "" ? null : Number(s.score), comment: s.comment.slice(0, 1000) })),
    p_comments: input.comments.slice(0, 4000),
    p_coi_declared: input.coiDeclared,
    p_has_conflict: input.hasConflict,
    p_conflict_details: input.conflictDetails.slice(0, 1000),
    p_submit: input.submit,
  });
  if (error) return { ok: false, error: friendlyError(error) };
  revalidatePath("/jury", "layout");
  const r = data as { status: string; weighted_score?: number };
  return { ok: true, message: r.status === "submitted" ? `Final evaluation submitted (weighted score ${r.weighted_score}).` : "Draft saved.", data: r };
}
