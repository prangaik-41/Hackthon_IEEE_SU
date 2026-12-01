// Reference capture for external sites (they rarely reach network idle):
//   node tests/visual/capture-external.mjs <url> out-prefix [width] [height]
// Saves <out-prefix>-viewport.png (first screen) and <out-prefix>-full.png (whole page) plus a text outline.
import puppeteer from "puppeteer-core";
import { existsSync, writeFileSync } from "node:fs";

const [url, prefix = "docs/reference/site", width = "1440", height = "900"] = process.argv.slice(2);
const CHROME = process.env.CHROME_PATH || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: Number(width), height: Number(height) });
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
await new Promise((r) => setTimeout(r, 6000));
await page.screenshot({ path: `${prefix}-viewport.png` });
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
  window.scrollTo(0, 0);
});
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: `${prefix}-full.png`, fullPage: true });
const outline = await page.evaluate(() => {
  const items = [];
  document.querySelectorAll("h1, h2, h3, nav a, section, footer").forEach((el) => {
    const tag = el.tagName.toLowerCase();
    const textContent = (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, tag === "section" ? 160 : 90);
    const rect = el.getBoundingClientRect();
    if (textContent) items.push(`${tag} y=${Math.round(rect.top + window.scrollY)} h=${Math.round(rect.height)}: ${textContent}`);
  });
  const style = getComputedStyle(document.body);
  return [`title: ${document.title}`, `bodyHeight: ${document.body.scrollHeight}`, `font: ${style.fontFamily}`, `bg: ${style.backgroundColor}`, ...items].join("\n");
});
writeFileSync(`${prefix}-outline.txt`, outline);
await browser.close();
