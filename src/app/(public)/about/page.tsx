import { PageHero } from "@/components/site/section";
import { IntroSection, HighlightsSection, CtaSection } from "@/components/site/home-sections";
import { getSettings } from "@/lib/data";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHero eyebrow="About" title={settings.event_title} description={`Organized by the ${settings.organizer} under ${settings.affiliation}.`} />
      <IntroSection settings={settings} />
      <HighlightsSection settings={settings} />
      <CtaSection />
    </>
  );
}
