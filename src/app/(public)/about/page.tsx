import { PageHero } from "@/components/site/section";
import { IntroSection, HighlightsSection, CtaSection, PastEventsSection, SocialSection } from "@/components/site/home-sections";
import { LeadershipSection } from "@/components/site/leadership-section";
import { getPastEvents, getSettings } from "@/lib/data";

export const metadata = { title: "About" };

export default async function AboutPage() {
  const [settings, events] = await Promise.all([getSettings(), getPastEvents()]);
  return (
    <>
      <PageHero eyebrow="About" title={settings.event_title} description={`Organized by the ${settings.organizer} under ${settings.affiliation}.`} />
      <IntroSection settings={settings} photo={events.find((e) => e.slug === "physical-ai-expert-talk")?.cover_image ?? null} />
      <LeadershipSection />
      <HighlightsSection settings={settings} />
      <PastEventsSection events={events} social={settings.social_links ?? {}} />
      <SocialSection social={settings.social_links ?? {}} />
      <CtaSection />
    </>
  );
}
