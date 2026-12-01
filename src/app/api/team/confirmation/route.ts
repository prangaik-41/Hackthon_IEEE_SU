import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getMyTeamContext, getSettings } from "@/lib/data";
import { registrationConfirmationPdf } from "@/lib/pdf";
import { INSTITUTION_STATUS, TEAM_STATUS } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import { formatDateTime } from "@/lib/utils";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ctx = await getMyTeamContext(user.id);
  if (!ctx || !["registration_submitted", "approved"].includes(ctx.team.status)) {
    return NextResponse.json({ error: "Registration has not been submitted" }, { status: 404 });
  }
  const settings = await getSettings();
  const pdf = await registrationConfirmationPdf({
    eventTitle: settings.event_title,
    organizer: `${settings.event_subtitle} · ${settings.organizer}`,
    teamCode: ctx.team.team_code,
    teamName: ctx.team.name,
    category: ctx.categoryTitle,
    college: ctx.team.college,
    status: TEAM_STATUS[ctx.team.status].label,
    submittedAt: formatDateTime(ctx.team.registration_submitted_at),
    members: ctx.members.map((m) => ({
      slot: m.slot, role: m.role === "leader" ? "Leader" : "Member", name: m.profile?.full_name ?? m.email, email: m.email,
      emailVerified: m.verification?.email_status === "verified",
      institution: INSTITUTION_STATUS[m.verification?.institution_status ?? "not_submitted"].label,
    })),
    verifyUrl: ctx.team.status === "approved" ? `${siteUrl()}/verify/team/${ctx.team.team_code}` : null,
    generatedAt: formatDateTime(new Date().toISOString()),
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${ctx.team.team_code}-registration.pdf"`, "Cache-Control": "no-store" },
  });
}
