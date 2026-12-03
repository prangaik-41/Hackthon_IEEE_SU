// Crawls every public page and the internal links on them; reports broken links.
//   BASE_URL=https://ieee-project-exhibition.vercel.app node tests/visual/link-check.mjs
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const START = ["/", "/about", "/competition", "/categories", "/timeline", "/events", "/rules", "/faq", "/contact",
  "/announcements", "/showcase", "/results", "/verify", "/register", "/login", "/privacy", "/terms",
  "/register-team", "/dashboard", "/admin", "/sitemap.xml", "/robots.txt", "/opengraph-image", "/api/health"];

const seen = new Map();
const queue = [...START];
const SKIP = /^\/(api\/files|api\/admin|api\/cron|auth\/|invite\/)/;

async function check(path) {
  const res = await fetch(BASE + path, { redirect: "manual" });
  const location = res.headers.get("location");
  let links = [];
  if (res.status === 200 && (res.headers.get("content-type") || "").includes("text/html")) {
    const html = await res.text();
    links = [...html.matchAll(/href="(\/[^"#?]*)(?:[?#][^"]*)?"/g)].map((m) => m[1]).filter((l) => !l.startsWith("/_next") && !SKIP.test(l));
  }
  return { status: res.status, location, links };
}

const problems = [];
while (queue.length) {
  const batch = queue.splice(0, 8).filter((p) => !seen.has(p));
  batch.forEach((p) => seen.set(p, null));
  const results = await Promise.all(batch.map(async (p) => [p, await check(p).catch((e) => ({ status: 0, error: e.message, links: [] }))]));
  for (const [path, r] of results) {
    seen.set(path, r.status);
    const ok = (r.status >= 200 && r.status < 300) || ((r.status === 307 || r.status === 308) && /\/login|\/register|\/forbidden/.test(r.location ?? ""));
    if (!ok) problems.push(`${r.status} ${path}${r.location ? ` -> ${r.location}` : ""}${r.error ? ` (${r.error})` : ""}`);
    for (const l of r.links) if (!seen.has(l) && !queue.includes(l)) queue.push(l);
  }
}
console.log(`Checked ${seen.size} URLs on ${BASE}`);
if (problems.length) {
  console.log("Problems:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("All links OK");
