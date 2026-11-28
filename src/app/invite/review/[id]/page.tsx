import { notFound } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { AcceptInvitationForm } from "@/components/dashboard/accept-invitation-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { INVITATION_COLUMNS } from "@/lib/data";
import type { Profile } from "@/lib/types";

export const metadata = { title: "Review invitation" };

export default async function ReviewInvitation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/invite/review/${id}`);
  const supabase = await createClient();
  const [{ data: list }, { data: row }, { data: profile }] = await Promise.all([
    supabase.rpc("my_pending_invitations"),
    supabase.from("team_invitations").select(INVITATION_COLUMNS).eq("id", id).maybeSingle(),
    supabase.from("participant_profiles").select("*").eq("user_id", user.id).maybeSingle(),
  ]);
  const summary = ((list as { invitation_id: string; team_name: string; team_code: string; leader_name: string; slot: number }[]) ?? []).find((i) => i.invitation_id === id);
  if (!summary || !row) notFound();
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Join {summary.team_name}</h1>
      <Card>
        <CardHeader title={`Invitation from ${summary.leader_name}`} description={`Team ID ${summary.team_code} · Member ${summary.slot}`} />
        <CardBody>
          <AcceptInvitationForm invitation={{ ...summary, ...(row as Record<string, string>), invitation_id: id, full_name: (row as { full_name: string }).full_name }} profile={profile as Profile | null} />
        </CardBody>
      </Card>
    </div>
  );
}
