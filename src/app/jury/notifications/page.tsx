import { NotificationsList } from "@/components/dashboard/notifications-list";
import { requireUser } from "@/lib/auth";

export default async function JuryNotifications() {
  const user = await requireUser("/jury/notifications");
  return <NotificationsList userId={user.id} />;
}
