import { LeadershipSection } from "@/components/site/leadership-section";
import {
  AnnouncementsStrip, CategoriesSection, CriteriaSection, CtaSection, FaqSection, HeroSection, HighlightsSection,
  IntroSection, PastEventsSection, ProcessSection, RoundsSection, StatsStrip, TimelineSection, effectiveStage,
} from "@/components/site/home-sections";
import {
  getCategories, getCriteria, getFaqs, getPastEvents, getProcessSteps, getRounds, getSettings, getTimeline,
  getVisibleAnnouncements, registrationState,
} from "@/lib/data";

export default async function HomePage() {
  const [settings, categories, steps, timeline, criteria, faqs, announcements, events, rounds] = await Promise.all([
    getSettings(), getCategories(), getProcessSteps(), getTimeline(), getCriteria(), getFaqs(), getVisibleAnnouncements(3), getPastEvents(), getRounds(),
  ]);
  const social = settings.social_links ?? {};
  const aboutPhoto = events.find((e) => e.slug === "ieee-coding-challenge-2026")?.cover_image ?? events[0]?.cover_image ?? null;
  return (
    <>
      <HeroSection settings={settings} registration={registrationState(settings)} rounds={rounds} domainCount={categories.length} />
      <StatsStrip domainCount={categories.length} roundCount={rounds.length} finaleDate={settings.event_date} />
      <AnnouncementsStrip announcements={announcements} />
      <IntroSection settings={settings} photo={aboutPhoto} />
      <RoundsSection rounds={rounds} currentStage={effectiveStage(settings, rounds)} />
      <CategoriesSection categories={categories} />
      <HighlightsSection settings={settings} />
      <PastEventsSection events={events} social={social} />
      <LeadershipSection />
      <ProcessSection steps={steps} />
      <TimelineSection events={timeline} settings={settings} />
      <CriteriaSection criteria={criteria} />
      <FaqSection faqs={faqs} />
      <CtaSection />
    </>
  );
}
