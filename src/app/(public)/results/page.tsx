import { Trophy } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { EmptyState, Table, Td, Th } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Results" };

type Row = { position: number | null; award: string | null; team_name: string; team_code: string; project_title: string; category_title: string | null };

export default async function ResultsPage() {
  const settings = await getSettings();
  let rows: Row[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("public_results");
    rows = (data as Row[]) ?? [];
  }
  const groups = rows.reduce<Record<string, Row[]>>((acc, r) => {
    const k = r.category_title ?? "Overall";
    (acc[k] ||= []).push(r);
    return acc;
  }, {});
  return (
    <>
      <PageHero eyebrow="Results" title="Official results" description={settings.results_published ? "Congratulations to all teams." : undefined} />
      <Section>
        {!settings.results_published || rows.length === 0 ? (
          <EmptyState icon={Trophy} title="Results have not been published yet" description="Results will appear here once the organizing committee officially publishes them." />
        ) : (
          <div className="space-y-10">
            {Object.entries(groups).map(([category, list]) => (
              <div key={category}>
                <h2 className="mb-4 text-xl font-bold">{category}</h2>
                <Table>
                  <thead><tr><Th>Rank</Th><Th>Team</Th><Th>Project</Th><Th>Category</Th><Th>Award / Recognition</Th></tr></thead>
                  <tbody>
                    {list.map((r) => (
                      <tr key={r.team_code}>
                        <Td className="font-display text-lg font-bold text-electric">{r.position ?? "—"}</Td>
                        <Td><span className="font-semibold">{r.team_name}</span><span className="block text-xs text-muted">{r.team_code}</span></Td>
                        <Td>{r.project_title}</Td>
                        <Td>{r.category_title ?? "—"}</Td>
                        <Td>{r.award ?? "—"}</Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
