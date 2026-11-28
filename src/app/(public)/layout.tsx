import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { getSettings } from "@/lib/data";
import { getCurrentUser, homeForRole } from "@/lib/auth";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, user] = await Promise.all([getSettings(), getCurrentUser()]);
  return (
    <>
      <Navbar dashboardHref={user ? homeForRole(user.account.role) : null} social={settings.social_links ?? {}} />
      <main id="main">{children}</main>
      <Footer settings={settings} />
    </>
  );
}
