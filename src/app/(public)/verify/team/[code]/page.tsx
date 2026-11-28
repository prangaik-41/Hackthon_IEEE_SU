import Link from "next/link";
import { BadgeCheck, XCircle } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Team verification" };

type Info = { team_code: string; name: string; college: string; department: string; category: string | null; approved_at: string | null; member_count: number; project_title: string | null; event_title: string };

export default async function TeamVerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let info: Info | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("public_team_info", { p_code: decodeURIComponent(code).slice(0, 60) });
    info = data as Info | null;
  }
  return (
    <>
      <PageHero eyebrow="Verification" title="Team verification" />
      <Section>
        <div className="mx-auto max-w-2xl">
          {info ? (
            <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-3 text-emerald-700"><BadgeCheck className="size-8" /><p className="text-lg font-bold">Approved, verified team</p></div>
              <p className="mt-1 text-sm text-muted">{info.event_title}</p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                {[
                  ["Team ID", info.team_code], ["Team name", info.name], ["Institution", info.college], ["Department", info.department],
                  ["Category", info.category ?? "—"], ["Verified members", `${info.member_count} of 4`], ["Approved on", formatDate(info.approved_at)],
                  ["Project", info.project_title ?? "Not public"],
                ].map(([k, v]) => (
                  <div key={k}><dt className="text-xs tracking-wide text-muted uppercase">{k}</dt><dd className="font-semibold">{v}</dd></div>
                ))}
              </dl>
              <p className="mt-6 text-xs text-muted">Personal participant information is not displayed publicly.</p>
            </div>
          ) : (
            <div className="rounded-3xl border border-red-200 bg-white p-8">
              <div className="flex items-center gap-3 text-red-700"><XCircle className="size-8" /><p className="text-lg font-bold">No approved team found</p></div>
              <p className="mt-2 text-sm text-muted">Team ID <span className="font-mono">{decodeURIComponent(code)}</span> does not correspond to an approved registration.</p>
            </div>
          )}
          <Link href="/verify" className={buttonClass("outline", "sm", "mt-6")}>Verify another</Link>
        </div>
      </Section>
    </>
  );
}
