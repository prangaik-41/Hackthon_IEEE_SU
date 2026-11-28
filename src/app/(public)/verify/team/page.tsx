import { redirect } from "next/navigation";

export default async function TeamLookup({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 60);
  redirect(clean ? `/verify/team/${clean}` : "/verify");
}
