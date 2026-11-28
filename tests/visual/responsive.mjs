// Responsive check (acceptance TEST 15): loads pages at mobile, tablet and desktop
// viewports with real device emulation, fails on horizontal overflow, and saves
// screenshots to docs/screenshots.  Usage: BASE_URL=http://localhost:3000 node tests/visual/responsive.mjs
import puppeteer from "puppeteer-core";
import { existsSync, mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => existsSync(p));
const PAGES = (process.env.PAGES || "/,/about,/competition,/categories,/timeline,/rules,/faq,/contact,/announcements,/results,/showcase,/verify,/login,/register,/forgot-password,/verify-email,/privacy,/terms,/does-not-exist").split(",");
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "tablet", width: 820, height: 1180, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", width: 1440, height: 900 },
];
const SHOTS = new Set((process.env.SHOTS || "/,/login,/rules").split(","));
mkdirSync("docs/screenshots", { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
let failures = 0;
for (const vp of VIEWPORTS) {
  const page = await browser.newPage();
  await page.setViewport(vp);
  // Reduced motion renders reveal animations in their final state (also verifies the a11y path).
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  for (const path of PAGES) {
    const res = await page.goto(BASE + path, { waitUntil: "networkidle0", timeout: 30000 });
    await new Promise((r) => setTimeout(r, 400));
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      const over = doc.scrollWidth - doc.clientWidth;
      const culprits = over > 1
        ? [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 1 && getComputedStyle(el).position !== "fixed")
            .slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`)
        : [];
      return { over, culprits };
    });
    const ok = overflow.over <= 1 && res && res.status() < 500;
    if (!ok) failures++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${vp.name.padEnd(7)} ${String(res?.status()).padEnd(4)} ${path}${overflow.over > 1 ? `  overflow ${overflow.over}px: ${overflow.culprits.join(" | ")}` : ""}`);
    if (SHOTS.has(path)) {
      // Scroll through the page so scroll-triggered reveal animations run before capturing.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
        window.scrollTo(0, 0);
      });
      await new Promise((r) => setTimeout(r, 800));
      const name = `${path === "/" ? "home" : path.slice(1).replace(/\//g, "-")}-${vp.name}.png`;
      await page.screenshot({ path: `docs/screenshots/${name}`, fullPage: vp.name !== "desktop" });
    }
  }
  await page.close();
}
await browser.close();
console.log(failures ? `\n${failures} responsive check(s) failed` : "\nAll responsive checks passed");
process.exit(failures ? 1 : 0);
