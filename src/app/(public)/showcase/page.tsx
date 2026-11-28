import Link from "next/link";
import { Search, Lightbulb } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { EmptyState } from "@/components/ui/misc";
import { Input, Select } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getCategories } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { publicShowcaseUrls } from "@/lib/storage";
import { DEVELOPMENT_STAGES } from "@/lib/constants";

export const metadata = { title: "Innovation Showcase" };

type Item = { id: string; title: string; team_name: string; category_title: string | null; summary: string | null; technologies: string[]; development_stage: string | null; cover_path: string | null };

export default async function ShowcasePage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q = "", category = "" } = await searchParams;
  const categories = await getCategories();
  let items: Item[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("public_projects", {
      p_search: q.slice(0, 80) || null,
      p_category: /^[0-9a-f-]{36}$/.test(category) ? category : null,
    });
    items = (data as Item[]) ?? [];
  }
  const urls = await publicShowcaseUrls(items.map((i) => i.cover_path).filter(Boolean) as string[]);
  return (
    <>
      <PageHero eyebrow="Showcase" title="Innovation showcase" description="Projects approved by the organizing committee for public display.">
        <form className="mt-8 grid max-w-3xl gap-3 sm:grid-cols-[1fr_220px_auto]" role="search">
          <label htmlFor="q" className="sr-only">Search projects</label>
          <Input id="q" name="q" defaultValue={q} placeholder="Search by project, team, category or technology" className="h-12 border-white/15 bg-white/10 text-white placeholder:text-slate-400" />
          <label htmlFor="category" className="sr-only">Category</label>
          <Select id="category" name="category" defaultValue={category} className="h-12 border-white/15 bg-white/10 text-white [&>option]:text-ink">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select>
          <Button type="submit" size="lg" className="h-12"><Search className="size-4" /> Search</Button>
        </form>
      </PageHero>
      <Section>
        {items.length === 0 ? (
          <EmptyState icon={Lightbulb} title={q || category ? "No matching projects" : "The showcase will open soon"} description={q || category ? "Try a different search term or category." : "Approved projects will be featured here after screening."} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => (
              <Link key={p.id} href={`/showcase/${p.id}`} className="card-hover group flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
                <div className="relative aspect-[16/10] bg-gradient-to-br from-navy to-electric">
                  {p.cover_path && urls[p.cover_path] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={urls[p.cover_path]} alt={`${p.title} project image`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="bg-grid grid h-full place-items-center"><Lightbulb className="size-10 text-cyan" /></div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap gap-1.5">
                    {p.category_title ? <Badge tone="blue" dot={false}>{p.category_title}</Badge> : null}
                    {p.development_stage ? <Badge tone="neutral" dot={false}>{DEVELOPMENT_STAGES.find((s) => s.value === p.development_stage)?.label}</Badge> : null}
                  </div>
                  <h2 className="mt-3 text-lg font-semibold text-ink">{p.title}</h2>
                  <p className="text-sm font-medium text-electric">{p.team_name}</p>
                  <p className="mt-2 line-clamp-3 text-sm text-muted">{p.summary}</p>
                  {p.technologies.length ? <p className="mt-auto pt-3 text-xs text-muted">{p.technologies.slice(0, 5).join(" · ")}</p> : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
