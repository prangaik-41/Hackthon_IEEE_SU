import { NotificationsList } from "@/components/dashboard/notifications-list";
import { requireUser } from "@/lib/auth";

export default async function AdminNotifications() {
  const user = await requireUser("/admin/notifications");
  return <NotificationsList userId={user.id} />;
}
