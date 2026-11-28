import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, GitBranch as Github, PlayCircle } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { publicShowcaseUrls } from "@/lib/storage";
import { DEVELOPMENT_STAGES } from "@/lib/constants";

type Detail = {
  id: string; title: string; team_name: string; team_code: string; college: string; category: string | null; summary: string | null;
  abstract: string | null; problem_statement: string | null; proposed_solution: string | null; technologies: string[];
  applications: string | null; future_scope: string | null; development_stage: string | null; video_url: string | null;
  github_url: string | null; images: string[];
};

export default async function ShowcaseDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseConfigured() || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_project", { p_id: id });
  const p = data as Detail | null;
  if (!p) notFound();
  const urls = await publicShowcaseUrls(p.images);
  const sections: [string, string | null][] = [
    ["Problem statement", p.problem_statement], ["Proposed solution", p.proposed_solution], ["Abstract", p.abstract],
    ["Practical applications", p.applications], ["Future scope", p.future_scope],
  ];
  return (
    <>
      <PageHero eyebrow={p.category ?? "Showcase"} title={p.title} description={`${p.team_name} · ${p.college}`}>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/showcase" className={buttonClass("light", "sm")}><ArrowLeft className="size-4" /> All projects</Link>
          {p.video_url ? <a href={p.video_url} target="_blank" rel="noopener noreferrer" className={buttonClass("accent", "sm")}><PlayCircle className="size-4" /> Prototype video</a> : null}
          {p.github_url ? <a href={p.github_url} target="_blank" rel="noopener noreferrer" className={buttonClass("light", "sm")}><Github className="size-4" /> Repository</a> : null}
        </div>
      </PageHero>
      <Section>
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            {p.summary ? <p className="text-lg leading-relaxed text-ink">{p.summary}</p> : null}
            {sections.map(([k, v]) => v ? (
              <div key={k} className="rounded-2xl border border-line bg-white p-6">
                <h2 className="text-lg font-semibold">{k}</h2>
                <p className="prose-content mt-2 text-sm leading-relaxed text-muted">{v}</p>
              </div>
            ) : null)}
          </div>
          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-white p-6">
              <h2 className="font-semibold">Project details</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Team</dt><dd className="font-medium">{p.team_name}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Team ID</dt><dd className="font-mono text-xs">{p.team_code}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Stage</dt><dd>{DEVELOPMENT_STAGES.find((s) => s.value === p.development_stage)?.label ?? "—"}</dd></div>
              </dl>
              {p.technologies.length ? <div className="mt-4 flex flex-wrap gap-1.5">{p.technologies.map((t) => <Badge key={t} tone="blue" dot={false}>{t}</Badge>)}</div> : null}
            </div>
            {p.images.map((path) => urls[path] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={path} src={urls[path]} alt={`${p.title} project image`} className="w-full rounded-2xl border border-line object-cover" />
            ) : null)}
          </aside>
        </div>
      </Section>
    </>
  );
}
