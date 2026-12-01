import Link from "next/link";
import { Mail } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";
import { getFaqs, getSettings } from "@/lib/data";
import { StudentContactCards } from "@/components/site/student-contacts";

export const metadata = { title: "Help and Support" };

export default async function HelpPage() {
  const [faqs, settings] = await Promise.all([getFaqs(), getSettings()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Help and Support" />
      <Card>
        <CardHeader title="Contact our student members" description="Call or WhatsApp for quick help. Please mention your Team ID." />
        <CardBody>
          <StudentContactCards contacts={settings.student_contacts ?? []} />
          {settings.contact_email ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-sm text-muted">Official email: {settings.contact_email}</p>
              <a href={`mailto:${settings.contact_email}?subject=${encodeURIComponent("Support request")}`} className={buttonClass("primary", "sm")}><Mail className="size-4" /> Email support</a>
            </div>
          ) : null}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Frequently asked questions" action={<Link className="text-sm font-semibold text-electric" href="/rules">Read the rules</Link>} />
        <CardBody className="space-y-3">
          {faqs.map((f) => (
            <details key={f.id} className="rounded-xl border border-line p-4">
              <summary className="cursor-pointer font-semibold">{f.question}</summary>
              <p className="prose-content mt-2 text-sm text-muted">{f.answer}</p>
            </details>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
