import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMyTeamContext, getSettings } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { submissionReceiptPdf } from "@/lib/pdf";
import { formatDateTime } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ctx = await getMyTeamContext(user.id);
  const project = ctx?.project;
  if (!ctx || !project || !project.submission_code) return NextResponse.json({ error: "No submission" }, { status: 404 });
  const requested = Number(request.nextUrl.searchParams.get("version") ?? project.current_version);
  const supabase = await createClient();
  const { data: version } = await supabase.from("project_submissions").select("version, submitted_at, files, snapshot").eq("project_id", project.id).eq("version", requested).maybeSingle();
  if (!version) return NextResponse.json({ error: "Version not found" }, { status: 404 });
  const settings = await getSettings();
  const snapshot = version.snapshot as { title?: string };
  const pdf = await submissionReceiptPdf({
    eventTitle: settings.event_title,
    organizer: `${settings.event_subtitle} · ${settings.organizer}`,
    submissionCode: project.submission_code,
    version: version.version,
    submittedAt: formatDateTime(version.submitted_at),
    teamCode: ctx.team.team_code,
    teamName: ctx.team.name,
    projectTitle: snapshot.title ?? project.title,
    category: ctx.categoryTitle,
    files: version.files as { kind: string; file_name: string }[],
    generatedAt: formatDateTime(new Date().toISOString()),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${project.submission_code}-v${version.version}.pdf"`, "Cache-Control": "no-store" },
  });
}
