/* eslint-disable @typescript-eslint/no-require-imports */
// Gera os PNGs do PWA a partir de public/icons/icon.svg (usa o Chromium do Playwright).
const { chromium } = require("playwright");
const { readFileSync } = require("node:fs");

const svg = readFileSync("public/icons/icon.svg", "utf8");
const alvos = [
  ["public/icons/icon-192.png", 192, false],
  ["public/icons/icon-512.png", 512, false],
  ["public/icons/apple-touch-icon.png", 180, false],
  ["public/icons/icon-maskable-512.png", 512, true],
];
(async () => {
const browser = await chromium.launch();
for (const [arquivo, tam, maskable] of alvos) {
  const page = await browser.newPage({ viewport: { width: tam, height: tam } });
  const pad = maskable ? Math.round(tam * 0.1) : 0;
  await page.setContent(
    `<html><body style="margin:0;background:#0b0f14"><div style="padding:${pad}px;width:${tam - 2 * pad}px;height:${tam - 2 * pad}px">${svg.replace("<svg", '<svg width="100%" height="100%"')}</div></body></html>`,
  );
  await page.screenshot({ path: arquivo, omitBackground: false });
  await page.close();
}
await browser.close();
console.log("ícones gerados");
})();
