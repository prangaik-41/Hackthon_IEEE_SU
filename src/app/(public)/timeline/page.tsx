import { PageHero } from "@/components/site/section";
import { TimelineSection } from "@/components/site/home-sections";
import { getSettings, getTimeline } from "@/lib/data";

export const metadata = { title: "Timeline" };

export default async function TimelinePage() {
  const [settings, events] = await Promise.all([getSettings(), getTimeline()]);
  return (
    <>
      <PageHero eyebrow="Timeline" title="Competition timeline" description="Every milestone from registration to the winner announcement." />
      <TimelineSection events={events} settings={settings} />
    </>
  );
}
