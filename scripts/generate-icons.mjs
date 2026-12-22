/**
 * Generates the PNG icons that browsers, iOS and the web manifest need from
 * `public/favicon.svg`. SVG-only icon sets are unreliable on iOS home screens and
 * in installable-app UIs, so we ship real PNGs as well.
 *
 *   node scripts/generate-icons.mjs
 *
 * Requires the Playwright Chromium build that is already a devDependency
 * (`npx playwright install chromium`).
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const svg = await readFile(path.join(root, 'public/favicon.svg'), 'utf8');

/** iOS does not support SVG touch icons; 180×180 is the standard size. */
const targets = [
  { file: 'public/apple-touch-icon.png', size: 180 },
  { file: 'public/icons/icon-192.png', size: 192 },
  { file: 'public/icons/icon-512.png', size: 512 },
];

async function launch() {
  try {
    return await chromium.launch();
  } catch {
    // Fall back to any Chromium build already present in the Playwright cache —
    // useful on machines where the pinned revision was never downloaded.
    const cache = path.join(process.env.USERPROFILE ?? process.env.HOME ?? '', 'AppData/Local/ms-playwright');
    const entries = await readdir(cache).catch(() => []);
    for (const entry of entries.filter((name) => name.startsWith('chromium-')).sort().reverse()) {
      const executablePath = path.join(cache, entry, 'chrome-win64', 'chrome.exe');
      try {
        return await chromium.launch({ executablePath });
      } catch {
        // try the next build
      }
    }
    throw new Error('No Chromium build found. Run: npx playwright install chromium');
  }
}

const browser = await launch();

for (const { file, size } of targets) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">
       <style>svg{display:block;width:${size}px;height:${size}px}</style>
       ${svg}
     </body></html>`,
  );

  const target = path.join(root, file);
  await mkdir(path.dirname(target), { recursive: true });
  const buffer = await page.screenshot({ omitBackground: true, type: 'png' });
  await writeFile(target, buffer);
  await page.close();

  console.log(`✓ ${file} (${size}×${size}, ${(buffer.length / 1024).toFixed(1)} kB)`);
}

await browser.close();
