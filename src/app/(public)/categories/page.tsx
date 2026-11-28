import { PageHero } from "@/components/site/section";
import { CategoriesSection } from "@/components/site/home-sections";
import { getCategories } from "@/lib/data";

export const metadata = { title: "Themes & Categories" };

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <>
      <PageHero eyebrow="Themes" title="Competition categories" description="Eligibility, project requirements, submission requirements and evaluation focus for each category." />
      <CategoriesSection categories={categories} detailed />
    </>
  );
}
