import Link from "next/link";
import { Mail } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { buttonClass } from "@/components/ui/button";
import { getFaqs, getSettings } from "@/lib/data";

export const metadata = { title: "Help and Support" };

export default async function HelpPage() {
  const [faqs, settings] = await Promise.all([getFaqs(), getSettings()]);
  return (
    <div className="space-y-6">
      <PageHeader title="Help and Support" />
      <Card>
        <CardHeader title="Contact the organizing committee" />
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">{settings.contact_email ? `Email ${settings.contact_email}. Include your Team ID in every message.` : "The official support email will be published soon."}</p>
          {settings.contact_email ? <a href={`mailto:${settings.contact_email}?subject=${encodeURIComponent("Support request")}`} className={buttonClass("primary", "sm")}><Mail className="size-4" /> Email support</a> : null}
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
