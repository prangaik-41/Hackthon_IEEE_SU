import { redirect } from "next/navigation";
import { getCurrentUser, homeForRole } from "@/lib/auth";

export default async function RegisterTeamEntry() {
  const user = await getCurrentUser();
  if (!user) redirect("/register?next=/dashboard/team/create");
  if (user.account.role !== "participant") redirect(homeForRole(user.account.role));
  redirect("/dashboard/team/create");
}
