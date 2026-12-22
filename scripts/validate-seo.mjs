#!/usr/bin/env node
/**
 * Fails the build when the SEO surface drifts from the deployed reality.
 *
 * Run after `npm run build`:
 *   node scripts/validate-seo.mjs
 *
 * Checks
 *  • the canonical production origin is the same everywhere (and the old,
 *    unresolvable origin never comes back);
 *  • every <loc> in sitemap.xml is a real, canonical page that exists in dist/;
 *  • every shipped HTML page has a unique title, a description, a canonical and
 *    parseable JSON-LD;
 *  • robots.txt, llms.txt and the web manifest point at the live origin and
 *    reference files that exist;
 *  • the declared PNG icons are actually PNGs.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');
const SITE = 'https://getyourownresume.netlify.app';
const DEAD_HOSTS = ['getownresume.netlify.app'];

const errors = [];
const notes = [];
const fail = (message) => errors.push(message);

const read = async (file) => {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return null;
  }
};

const walk = async (dir) => {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
};

// ── 1. Canonical origin consistency ───────────────────────────────────────────
const sourceFiles = [
  'index.html',
  ...(await walk(path.join(root, 'public')).catch(() => [])),
  ...(await walk(path.join(root, 'src')).catch(() => [])),
];

for (const file of sourceFiles) {
  const text = await read(file);
  if (!text) continue;
  for (const dead of DEAD_HOSTS) {
    if (text.includes(dead)) fail(`${path.relative(root, file)} still references the dead origin ${dead}`);
  }
  if (text.includes('netlify.app') && !text.includes(SITE) && !/\.md$/.test(file)) {
    notes.push(`${path.relative(root, file)} mentions netlify.app without ${SITE}`);
  }
}

// ── 2. dist presence ──────────────────────────────────────────────────────────
try {
  await stat(DIST);
} catch {
  console.error('✗ dist/ not found — run `npm run build` first.');
  process.exit(1);
}

const distFiles = await walk(DIST);
// Only real pages: index.html plus the branded 404. Verification-style files
// (for example the Search Console token file) are plain text, not documents.
const htmlFiles = distFiles.filter((file) => /(^|[\\/])(index|404)\.html$/.test(file));

// ── 3. Sitemap ────────────────────────────────────────────────────────────────
const sitemap = await read(path.join(DIST, 'sitemap.xml'));
if (!sitemap) {
  fail('dist/sitemap.xml is missing');
} else {
  if (!sitemap.trimStart().startsWith('<?xml')) fail('sitemap.xml must start with an XML declaration');

  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
  if (locs.length === 0) fail('sitemap.xml contains no <loc> entries');
  if (new Set(locs).size !== locs.length) fail('sitemap.xml contains duplicate <loc> entries');

  for (const loc of locs) {
    if (!loc.startsWith(`${SITE}/`)) fail(`sitemap entry is not on the production origin: ${loc}`);
    const { pathname } = new URL(loc);
    const target = pathname.endsWith('/')
      ? path.join(DIST, pathname, 'index.html')
      : path.join(DIST, pathname);
    try {
      await stat(target);
    } catch {
      fail(`sitemap entry has no matching file in dist: ${loc}`);
    }
  }
  notes.push(`sitemap: ${locs.length} URLs verified`);
}

// ── 4. Every HTML page: unique title, description, canonical, valid JSON-LD ───
const titles = new Map();
for (const file of htmlFiles) {
  const relative = path.relative(DIST, file).replace(/\\/g, '/');
  const html = await read(file);
  if (!html) continue;
  const isNotFoundPage = relative === '404.html';

  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim();
  if (!title) fail(`${relative}: missing <title>`);
  else if (titles.has(title)) fail(`${relative}: duplicate <title> ("${title}") also used by ${titles.get(title)}`);
  else titles.set(title, relative);

  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim();
  if (!description) fail(`${relative}: missing meta description`);

  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i)?.[1]?.trim();
  if (isNotFoundPage) {
    if (canonical) fail('404.html must not declare a canonical URL');
    if (!/name="robots"[^>]*noindex/i.test(html)) fail('404.html must be noindex');
  } else if (!canonical) {
    fail(`${relative}: missing canonical link`);
  } else {
    if (!canonical.startsWith(`${SITE}/`)) fail(`${relative}: canonical is not on the production origin (${canonical})`);
    const expectedPath = relative === 'index.html' ? '/' : `/${relative.replace(/index\.html$/, '')}`;
    if (new URL(canonical).pathname !== expectedPath) {
      fail(`${relative}: canonical path ${new URL(canonical).pathname} should be ${expectedPath}`);
    }
  }

  for (const match of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      fail(`${relative}: invalid JSON-LD (${error.message})`);
    }
  }
}
notes.push(`html pages: ${htmlFiles.length} checked`);

// ── 5. robots.txt / llms.txt / manifest ───────────────────────────────────────
const robots = await read(path.join(DIST, 'robots.txt'));
if (!robots) fail('dist/robots.txt is missing');
else {
  if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) fail(`robots.txt must point at ${SITE}/sitemap.xml`);
  if (/^Disallow:\s*\/\s*$/m.test(robots)) fail('robots.txt blocks the whole site');
}

const llms = await read(path.join(DIST, 'llms.txt'));
if (!llms) fail('dist/llms.txt is missing');
else if (!llms.includes(SITE)) fail(`llms.txt must reference ${SITE}`);

const manifestText = await read(path.join(DIST, 'site.webmanifest'));
if (!manifestText) fail('dist/site.webmanifest is missing');
else {
  let manifest;
  try {
    manifest = JSON.parse(manifestText);
  } catch (error) {
    fail(`site.webmanifest is not valid JSON (${error.message})`);
  }
  if (manifest) {
    if (!manifest.name || !manifest.short_name) fail('site.webmanifest needs name and short_name');
    if (!Array.isArray(manifest.icons) || manifest.icons.length === 0) fail('site.webmanifest needs icons');
    for (const icon of manifest.icons ?? []) {
      const target = path.join(DIST, icon.src.replace(/^\//, ''));
      try {
        await stat(target);
      } catch {
        fail(`site.webmanifest icon is missing from dist: ${icon.src}`);
      }
    }
  }
}

// ── 6. PNG icons are real PNGs ───────────────────────────────────────────────
for (const icon of ['apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png']) {
  const file = path.join(DIST, icon);
  try {
    const buffer = await readFile(file);
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (!isPng) fail(`${icon} is not a PNG file`);
  } catch {
    fail(`${icon} is missing from dist`);
  }
}

// ── Report ───────────────────────────────────────────────────────────────────
for (const note of notes) console.log(`• ${note}`);

if (errors.length > 0) {
  console.error(`\n✗ SEO validation failed with ${errors.length} problem(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`\n✓ SEO surface is consistent (origin ${SITE})`);
