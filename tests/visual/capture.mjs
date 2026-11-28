// Full-page desktop capture: BASE_URL=... node tests/visual/capture.mjs /path out.png [width]
import puppeteer from "puppeteer-core";
import { existsSync } from "node:fs";
const [path = "/", out = "docs/screenshots/capture.png", width = "1440"] = process.argv.slice(2);
const CHROME = process.env.CHROME_PATH || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: Number(width), height: 900 });
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
await page.goto((process.env.BASE_URL || "http://localhost:3000") + path, { waitUntil: "networkidle0" });
await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } window.scrollTo(0, 0); });
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: out, fullPage: true });
await browser.close();
