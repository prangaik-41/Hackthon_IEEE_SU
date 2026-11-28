import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="relative grid min-h-screen place-items-center overflow-hidden bg-navy px-4 text-white">
      <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative w-full max-w-md text-center">
        <p className="font-display text-7xl font-bold text-gradient">404</p>
        <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
        <p className="mt-2 text-slate-400">The page you are looking for does not exist or has moved.</p>
        <Link href="/" className={buttonClass("accent", "md", "mt-6")}>Back to home</Link>
      </div>
    </main>
  );
}
