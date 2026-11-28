// Desktop layout audit across common PC resolutions.
//   BASE_URL=http://localhost:3000 node tests/visual/desktop-audit.mjs
// Checks: horizontal overflow, navbar collisions/wrapping, hero fits the first screen,
// clipped text; saves above-the-fold screenshots to docs/screenshots/desktop/.
import puppeteer from "puppeteer-core";
import { existsSync, mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const SIZES = [[1280, 720], [1366, 768], [1440, 900], [1536, 864], [1600, 900], [1920, 1080], [2560, 1440]];
const PAGES = (process.env.PAGES || "/,/events,/competition,/login,/register,/rules,/timeline").split(",");
mkdirSync("docs/screenshots/desktop", { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
let problems = 0;
for (const [width, height] of SIZES) {
  const page = await browser.newPage();
  await page.setViewport({ width, height });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 300));
    const r = await page.evaluate(() => {
      const issues = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > doc.clientWidth + 1) issues.push(`horizontal overflow ${doc.scrollWidth - doc.clientWidth}px`);
      const nav = document.querySelector('nav[aria-label="Main"]');
      if (nav) {
        const navRect = nav.getBoundingClientRect();
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
        if (navRect.height > 4.5 * rem + 4) issues.push(`navbar wraps (height ${Math.round(navRect.height)}px)`);
        const kids = [...nav.children].filter((el) => getComputedStyle(el).display !== "none").map((el) => el.getBoundingClientRect());
        for (let i = 1; i < kids.length; i++) if (kids[i].left < kids[i - 1].right - 1) issues.push("navbar items overlap");
        nav.querySelectorAll("a, button").forEach((el) => {
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== "none") issues.push(`clipped nav item "${el.textContent.trim().slice(0, 20)}"`);
        });
      }
      const track = [...document.querySelectorAll('[aria-label="Competition stages"]')].find((el) => el.getBoundingClientRect().height > 0);
      const cta = document.querySelector('a[href="/register-team"].h-13, section a[href="/register-team"]');
      const hero = track ? track.getBoundingClientRect() : null;
      if (cta && track && cta.getBoundingClientRect().bottom > window.innerHeight) issues.push(`CTA below the fold (${Math.round(cta.getBoundingClientRect().bottom)}px)`);
      // text clipped horizontally anywhere visible
      let clipped = 0;
      document.querySelectorAll("h1, h2, h3, p, a, button, dd, dt, span").forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.overflow === "hidden" && cs.textOverflow !== "ellipsis" && !cs.webkitLineClamp && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) clipped++;
      });
      if (clipped) issues.push(`${clipped} clipped text element(s)`);
      return { issues, trackBottom: hero ? Math.round(hero.bottom) : null, vh: window.innerHeight };
    });
    if (path === "/" && r.trackBottom && r.trackBottom > r.vh) r.issues.push(`hero taller than screen: competition track ends at ${r.trackBottom}px (viewport ${r.vh}px)`);
    if (r.issues.length) problems++;
    console.log(`${r.issues.length ? "FIX " : "OK  "} ${String(width).padStart(4)}x${height} ${path.padEnd(13)} ${r.issues.join("; ")}`);
    if (path === "/" || path === "/events" || path === "/login") {
      await page.screenshot({ path: `docs/screenshots/desktop/${(path === "/" ? "home" : path.slice(1))}-${width}x${height}.png` });
    }
  }
  await page.close();
}
await browser.close();
console.log(problems ? `\n${problems} page/size combination(s) need attention` : "\nAll desktop layouts fit");
