// Draws the app icons from one SVG. Run again after changing the artwork.
import { chromium } from "@playwright/test";

const rays = Array.from({ length: 12 }, (_, i) => `<path d="M256 256L206 -160H306Z" transform="rotate(${i * 30} 256 256)"/>`).join("");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
<rect width="512" height="512" fill="#f6b931"/><g fill="#fbf1d9" opacity=".6">${rays}</g>
<g transform="rotate(-7 256 256)"><rect x="148" y="112" width="216" height="302" rx="34" fill="#1d2259"/>
<rect x="160" y="112" width="192" height="276" rx="26" fill="#c23a22"/>
<path d="M194 170H320V216L272 336H216L260 224H194Z" fill="#fffaec"/></g></svg>`;

const browser = await chromium.launch({ channel: "chrome" });
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0;height:100vh}svg{display:block}</style>${svg}`);
  await page.screenshot({ path: `public/icon-${size}.png` });
  await page.close();
}
await browser.close();
