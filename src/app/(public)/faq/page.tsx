import { PageHero } from "@/components/site/section";
import { FaqSection } from "@/components/site/home-sections";
import { getFaqs } from "@/lib/data";

export const metadata = { title: "FAQ" };

export default async function FaqPage() {
  const faqs = await getFaqs();
  return (
    <>
      <PageHero eyebrow="Help" title="Frequently asked questions" />
      <FaqSection faqs={faqs} />
    </>
  );
}
