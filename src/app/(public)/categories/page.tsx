import { PageHero } from "@/components/site/section";
import { CategoriesSection } from "@/components/site/home-sections";
import { getCategories } from "@/lib/data";

export const metadata = { title: "Competition Domains" };

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <>
      <PageHero eyebrow="Domains" title="Competition domains" description="Twelve problem domains for IEEE INNOVATE 2K26 — eligibility, project requirements, submission requirements and evaluation focus for each domain." />
      <CategoriesSection categories={categories} detailed />
    </>
  );
}
