import { redirect } from "next/navigation";
import { TeamWizard } from "@/components/dashboard/team-wizard";
import { PageHeader, EmptyState } from "@/components/ui/misc";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories, getSettings, registrationState } from "@/lib/data";
import { CalendarX } from "lucide-react";

export const metadata = { title: "Register your team" };

export default async function CreateTeamPage() {
  const user = await requireUser("/dashboard/team/create");
  const supabase = await createClient();
  const { data: membership } = await supabase.from("team_members").select("team_id").eq("user_id", user.id).maybeSingle();
  if (membership) redirect("/dashboard/team");
  const [categories, settings, { data: profile }] = await Promise.all([
    getCategories(), getSettings(), supabase.from("participant_profiles").select("*").eq("user_id", user.id).maybeSingle(),
  ]);
  const reg = registrationState(settings);
  return (
    <div>
      <PageHeader eyebrow="Team registration" title="Register your team" description={`${settings.min_team_size ?? 2} to ${settings.team_size ?? 4} student innovators: you as Team Leader plus ${Math.max(1, (settings.min_team_size ?? 2) - 1)}–${(settings.team_size ?? 4) - 1} invited members who must each accept and verify individually.`} />
      {!reg.open ? (
        <EmptyState icon={CalendarX} title={reg.label} description="Team registration is not open at the moment. You will be notified when it opens." />
      ) : (
        <TeamWizard
          accountEmail={user.email}
          accountName={user.account.full_name ?? ""}
          categories={categories.map((c) => ({ id: c.id, title: c.title }))}
          minTeamSize={settings.min_team_size ?? 2}
          maxTeamSize={settings.team_size ?? 4}
          profile={{
            full_name: profile?.full_name ?? "", personal_email: profile?.personal_email ?? "", mobile: profile?.mobile ?? "",
            college: profile?.college ?? "", department: profile?.department ?? "", academic_year: profile?.academic_year ?? "",
            enrollment_no: profile?.enrollment_no ?? "", linkedin_url: profile?.linkedin_url ?? "",
          }}
        />
      )}
    </div>
  );
}
