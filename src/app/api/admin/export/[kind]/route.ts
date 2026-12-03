import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function csv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "\uFEFF";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "\uFEFF" + [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\r\n");
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const user = await getCurrentUser();
  if (!user || !["super_admin", "competition_admin"].includes(user.account.role) || !user.account.is_active) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const supabase = await createClient();
  const sp = request.nextUrl.searchParams;
  let rows: Record<string, unknown>[] = [];

  if (kind === "teams") {
    let q = supabase.from("teams").select("team_code, name, status, college, department, academic_year, created_at, registration_submitted_at, reviewed_at, review_note, is_shortlisted, category:competition_categories(title), team_members(count)").order("team_code");
    if (sp.get("status")) q = q.eq("status", sp.get("status")!);
    if (/^[0-9a-f-]{36}$/.test(sp.get("category") ?? "")) q = q.eq("category_id", sp.get("category")!);
    const { data } = await q;
    rows = (data ?? []).map((t) => {
      const { category, team_members, ...rest } = t as unknown as Record<string, unknown> & { category: { title: string } | null; team_members: { count: number }[] };
      return { ...rest, category: category?.title ?? "", members: team_members?.[0]?.count ?? 0 };
    });
  } else if (kind === "participants" || kind === "verification") {
    const { data: members } = await supabase.from("team_members").select("user_id, role, slot, joined_at, team:teams(team_code, name)").order("team_id");
    const ids = (members ?? []).map((m) => m.user_id);
    const [{ data: users }, { data: profiles }, { data: verifs }] = ids.length ? await Promise.all([
      supabase.from("users").select("id, email").in("id", ids),
      supabase.from("participant_profiles").select("*").in("user_id", ids),
      supabase.from("participant_verifications").select("*").in("user_id", ids),
    ]) : [{ data: [] }, { data: [] }, { data: [] }];
    rows = (members ?? []).map((m) => {
      const team = m.team as unknown as { team_code: string; name: string } | null;
      const p = profiles?.find((x) => x.user_id === m.user_id);
      const v = verifs?.find((x) => x.user_id === m.user_id);
      const base = { team_code: team?.team_code, team_name: team?.name, role: m.role, slot: m.slot, full_name: p?.full_name, email: users?.find((u) => u.id === m.user_id)?.email };
      return kind === "participants"
        ? { ...base, mobile: p?.mobile, college: p?.college, department: p?.department, academic_year: p?.academic_year, enrollment_no: p?.enrollment_no, linkedin: p?.linkedin_url, joined_at: m.joined_at }
        : { ...base, email_status: v?.email_status, email_verified_at: v?.email_verified_at, institution_status: v?.institution_status, institution_submitted_at: v?.institution_submitted_at, reviewed_by: v?.institution_reviewed_by, reviewed_at: v?.institution_reviewed_at, review_reason: v?.institution_review_reason };
    });
  } else if (kind === "payments") {
    const { data } = await supabase.from("team_payments").select("category, ieee_membership_no, amount, utr, payer_name, status, submitted_at, reviewed_at, review_note, team:teams(team_code, name)").order("submitted_at");
    rows = (data ?? []).map((p) => {
      const { team, ...rest } = p as unknown as Record<string, unknown> & { team: { team_code: string; name: string } | null };
      return { team_code: team?.team_code, team_name: team?.name, ...rest };
    });
  } else if (kind === "projects") {
    const { data } = await supabase.from("projects").select("submission_code, title, status, development_stage, technologies, current_version, first_submitted_at, last_submitted_at, is_public, video_url, github_url, team:teams(team_code, name), category:competition_categories(title)").order("submission_code");
    rows = (data ?? []).map((p) => {
      const { team, category, ...rest } = p as unknown as Record<string, unknown> & { team: { team_code: string; name: string } | null; category: { title: string } | null };
      return { team_code: team?.team_code, team_name: team?.name, category: category?.title, ...rest };
    });
  } else if (kind === "scores") {
    const [{ data: evals }, { data: criteria }, { data: jury }] = await Promise.all([
      supabase.from("evaluations").select("id, status, weighted_score, has_conflict, submitted_at, overall_comments, jury_user_id, round:competition_rounds(name), project:projects(submission_code, title, team:teams(team_code, name)), evaluation_scores(criterion_id, score)"),
      supabase.from("evaluation_criteria").select("id, name").order("sort_order"),
      supabase.from("jury_members").select("user_id, display_name"),
    ]);
    rows = (evals ?? []).map((e) => {
      const ev = e as unknown as { status: string; weighted_score: number | null; has_conflict: boolean; submitted_at: string | null; overall_comments: string | null; jury_user_id: string; round: { name: string } | null; project: { submission_code: string; title: string; team: { team_code: string; name: string } | null } | null; evaluation_scores: { criterion_id: string; score: number }[] };
      const row: Record<string, unknown> = {
        submission_code: ev.project?.submission_code, project: ev.project?.title, team_code: ev.project?.team?.team_code, team: ev.project?.team?.name,
        round: ev.round?.name, jury: jury?.find((j) => j.user_id === ev.jury_user_id)?.display_name, status: ev.status, conflict: ev.has_conflict,
      };
      for (const c of criteria ?? []) row[c.name] = ev.evaluation_scores.find((s) => s.criterion_id === c.id)?.score ?? "";
      row.weighted_score = ev.weighted_score;
      row.submitted_at = ev.submitted_at;
      row.comments = ev.overall_comments;
      return row;
    });
  } else if (kind === "results") {
    const { data } = await supabase.from("results").select("position, award, is_published, published_at, team:teams(team_code, name), project:projects(submission_code, title), category:competition_categories(title)").order("position");
    rows = (data ?? []).map((r) => {
      const x = r as unknown as { position: number | null; award: string | null; is_published: boolean; published_at: string | null; team: { team_code: string; name: string } | null; project: { submission_code: string; title: string } | null; category: { title: string } | null };
      return { position: x.position, award: x.award, category: x.category?.title, team_code: x.team?.team_code, team: x.team?.name, submission_code: x.project?.submission_code, project: x.project?.title, published: x.is_published, published_at: x.published_at };
    });
  } else {
    return NextResponse.json({ error: "Unknown export" }, { status: 404 });
  }

  await supabase.rpc("admin_log", { p_action: "export.downloaded", p_entity_type: "export", p_entity_id: kind, p_details: { rows: rows.length } });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="peip-${kind}-${stamp}.csv"`, "Cache-Control": "no-store" },
  });
}
