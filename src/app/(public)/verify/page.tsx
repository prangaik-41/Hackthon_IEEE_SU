import { BadgeCheck, Users } from "lucide-react";
import { PageHero, Section } from "@/components/site/section";
import { Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Verify" };

export default function VerifyPage() {
  return (
    <>
      <PageHero eyebrow="Authenticity" title="Verify a certificate or team" description="Check the authenticity of certificates and approved team registrations." />
      <Section>
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
          <form id="certificate" action="/verify/certificate" method="get" className="rounded-2xl border border-line bg-white p-6">
            <BadgeCheck className="size-7 text-electric" />
            <h2 className="mt-3 text-lg font-semibold">Certificate verification</h2>
            <label htmlFor="code" className="mt-4 block text-sm font-medium">Certificate ID</label>
            <Input id="code" name="code" required placeholder="PEIP-CERT-2026-XXXXXXXXXX" className="mt-1.5 font-mono uppercase" maxLength={60} />
            <Button type="submit" className="mt-4 w-full">Verify certificate</Button>
          </form>
          <form id="team" action="/verify/team" method="get" className="rounded-2xl border border-line bg-white p-6">
            <Users className="size-7 text-electric" />
            <h2 className="mt-3 text-lg font-semibold">Team verification</h2>
            <label htmlFor="team" className="mt-4 block text-sm font-medium">Team ID</label>
            <Input id="team" name="code" required placeholder="IEEE-PEIP-2026-0001" className="mt-1.5 font-mono uppercase" maxLength={60} />
            <Button type="submit" className="mt-4 w-full">Verify team</Button>
          </form>
        </div>
      </Section>
    </>
  );
}
