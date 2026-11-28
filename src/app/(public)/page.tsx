import {
  AnnouncementsStrip, CategoriesSection, CriteriaSection, CtaSection, FaqSection, HeroSection, HighlightsSection,
  IntroSection, ProcessSection, TimelineSection,
} from "@/components/site/home-sections";
import { getCategories, getCriteria, getFaqs, getProcessSteps, getSettings, getTimeline, getVisibleAnnouncements, registrationState } from "@/lib/data";

export default async function HomePage() {
  const [settings, categories, steps, timeline, criteria, faqs, announcements] = await Promise.all([
    getSettings(), getCategories(), getProcessSteps(), getTimeline(), getCriteria(), getFaqs(), getVisibleAnnouncements(3),
  ]);
  return (
    <>
      <HeroSection settings={settings} registration={registrationState(settings)} />
      <AnnouncementsStrip announcements={announcements} />
      <IntroSection settings={settings} />
      <HighlightsSection settings={settings} />
      <CategoriesSection categories={categories} />
      <ProcessSection steps={steps} />
      <TimelineSection events={timeline} settings={settings} />
      <CriteriaSection criteria={criteria} />
      <FaqSection faqs={faqs} />
      <CtaSection />
    </>
  );
}
