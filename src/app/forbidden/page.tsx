import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Access denied" };

export default async function Forbidden({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <main id="main" className="grid min-h-screen place-items-center bg-light px-4">
      <div className="max-w-md text-center">
        <ShieldAlert className="mx-auto size-12 text-red-500" />
        <h1 className="mt-4 text-2xl font-bold">{reason === "inactive" ? "Account deactivated" : "Access denied"}</h1>
        <p className="mt-2 text-muted">{reason === "inactive" ? "Your account has been deactivated. Contact the organizers." : "You do not have permission to view this page."}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/" className={buttonClass("outline")}>Home</Link>
          <Link href="/dashboard" className={buttonClass("primary")}>My dashboard</Link>
        </div>
      </div>
    </main>
  );
}
