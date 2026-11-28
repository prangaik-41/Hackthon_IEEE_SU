import Link from "next/link";
import { Bell } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, cn } from "@/lib/utils";
import { markNotificationsReadAction } from "@/app/dashboard/actions";

export async function NotificationsList({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
  const items = (data ?? []) as { id: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string; kind: string }[];
  const unread = items.filter((i) => !i.read_at).length;
  return (
    <div>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up."}
        actions={unread ? (
          <ActionForm action={markNotificationsReadAction} showInlineError={false}><SubmitButton variant="outline" size="sm">Mark all as read</SubmitButton></ActionForm>
        ) : undefined}
      />
      {items.length === 0 ? <EmptyState icon={Bell} title="No notifications" /> : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id} className={cn("flex items-start gap-3 rounded-2xl border bg-white p-4", n.read_at ? "border-line" : "border-electric/40 shadow-sm")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read_at ? "bg-slate-300" : "bg-electric")} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{n.title}</p>
                {n.body ? <p className="text-sm text-muted">{n.body}</p> : null}
                <p className="mt-1 text-xs text-muted">{formatDateTime(n.created_at)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link ? <Link href={n.link} className="text-sm font-semibold text-electric">Open</Link> : null}
                {!n.read_at ? (
                  <ActionForm action={markNotificationsReadAction} showInlineError={false}>
                    <input type="hidden" name="id" value={n.id} />
                    <button type="submit" className="text-xs text-muted hover:text-ink">Mark read</button>
                  </ActionForm>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
