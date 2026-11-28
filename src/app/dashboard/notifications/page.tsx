import { NotificationsList } from "@/components/dashboard/notifications-list";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser("/dashboard/notifications");
  return <NotificationsList userId={user.id} />;
}
