import Link from "next/link";
import { BrandMark } from "@/components/site/logos";

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-light">
      <header className="bg-navy">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-4"><Link href="/"><BrandMark /></Link></div>
      </header>
      <main id="main" className="mx-auto max-w-4xl px-4 py-10">{children}</main>
    </div>
  );
}
