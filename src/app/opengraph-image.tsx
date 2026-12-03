import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Share preview for WhatsApp, LinkedIn, Instagram and other link previews.
export const runtime = "nodejs";
export const alt = "IEEE INNOVATE 2K26 — Section-Level Project Exhibition & Innovation Pitch, Sanjivani University";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function logo(file: string) {
  const data = await readFile(join(process.cwd(), "public", "brand", file));
  return `data:image/png;base64,${data.toString("base64")}`;
}

export default async function OpenGraphImage() {
  const [su, r10, sb, sdg] = await Promise.all([
    logo("su-logo.png"), logo("ieee-r10-sac.png"), logo("ieee-sb.png"), logo("ieee-sdg-club.png"),
  ]);
  const rounds = [
    ["Round 1 · Registration", "4 – 18 Dec 2026"],
    ["Round 2 · Second Round", "18 – 22 Dec 2026"],
    ["Round 3 · Grand Finale (Offline)", "27 Dec 2026"],
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "48px 64px", background: "linear-gradient(135deg, #f8fbff 0%, #e6f0fd 55%, #cfe6fb 100%)", color: "#0a1f44", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <img src={su} height={64} style={{ background: "#fff", borderRadius: 10, padding: 4 }} />
          <img src={r10} height={44} />
          <img src={sb} height={60} width={60} />
          <img src={sdg} height={60} width={60} />
        </div>
        <div style={{ display: "flex", marginTop: 44, fontSize: 92, fontWeight: 800, letterSpacing: -2 }}>
          <span>IEEE&nbsp;</span>
          <span style={{ color: "#1565d8" }}>INNOVATE</span>
          <span>&nbsp;2K26</span>
        </div>
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700, letterSpacing: 2, color: "#334a6e", textTransform: "uppercase" }}>
          Section-Level Project Exhibition &amp; Innovation Pitch
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 40 }}>
          {rounds.map(([label, date]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", background: "#ffffff", borderRadius: 18, padding: "16px 22px", border: "2px solid #dfe6f2" }}>
              <span style={{ fontSize: 20, color: "#56657f" }}>{label}</span>
              <span style={{ fontSize: 30, fontWeight: 800 }}>{date}</span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "center", fontSize: 24 }}>
          <span style={{ color: "#334a6e" }}>IEEE Student Branch · Sanjivani University · IEEE Region 10</span>
          <span style={{ background: "#1565d8", color: "#fff", borderRadius: 999, padding: "10px 26px", fontWeight: 700 }}>Registrations open</span>
        </div>
      </div>
    ),
    size,
  );
}
