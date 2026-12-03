import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

const PUBLIC_ROUTES = [
  "", "/about", "/competition", "/categories", "/timeline", "/events", "/rules", "/faq", "/contact",
  "/announcements", "/showcase", "/results", "/verify", "/register", "/login", "/privacy", "/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  return PUBLIC_ROUTES.map((path) => ({
    url: `${base}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/announcements" ? "daily" : "weekly",
    priority: path === "" ? 1 : path === "/register" || path === "/competition" ? 0.9 : 0.6,
  }));
}
