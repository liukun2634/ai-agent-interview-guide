import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const BASE = '/ai-agent-interview-guide';

const SKIP_PROTOCOLS = /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/)/i;

async function walkHtml(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files = [];
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      files.push(...(await walkHtml(full)));
    } else if (ent.name.endsWith('.html')) {
      files.push(full);
    }
  }
  return files;
}

async function fileExists(p) {
  try {
    const st = await fs.stat(p);
    return st.isFile();
  } catch {
    return false;
  }
}

function stripScriptAndStyle(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function extractIds(html) {
  const ids = new Set();
  const body = stripScriptAndStyle(html);
  const re = /\bid=(?:"([^"]+)"|'([^']+)')/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    ids.add(m[1] ?? m[2]);
  }
  return ids;
}

function extractLinks(html) {
  const links = [];
  const body = stripScriptAndStyle(html);
  const tagRe = /<(?:a|link|script|img|source|iframe)\b[^>]*>/gi;
  let tagMatch;
  while ((tagMatch = tagRe.exec(body)) !== null) {
    const tag = tagMatch[0];
    const attrRe = /\b(href|src)=(?:"([^"]*)"|'([^']*)')/gi;
    let attrMatch;
    while ((attrMatch = attrRe.exec(tag)) !== null) {
      links.push({
        attr: attrMatch[1].toLowerCase(),
        url: attrMatch[2] ?? attrMatch[3] ?? '',
      });
    }
  }
  return links;
}

async function resolveTargetFile(pathname) {
  const sub =
    pathname === BASE
      ? ''
      : pathname.startsWith(`${BASE}/`)
        ? pathname.slice(BASE.length + 1)
        : null;
  if (sub === null) return null;

  const decoded = decodeURIComponent(sub);
  const candidate = path.join(DIST_DIR, decoded);

  if (pathname.endsWith('/') || decoded === '') {
    const idx = path.join(candidate, 'index.html');
    if (await fileExists(idx)) return idx;
    return null;
  }

  if (await fileExists(candidate)) return candidate;
  const idxFallback = path.join(candidate, 'index.html');
  if (await fileExists(idxFallback)) return idxFallback;
  return null;
}

async function main() {
  const htmlFiles = await walkHtml(DIST_DIR);
  if (htmlFiles.length === 0) {
    console.error('check-links FAILED: no HTML files found in dist/. Run `npm run build` first.');
    process.exit(1);
  }

  const fileHtmlMap = new Map();
  const fileIdsMap = new Map();

  for (const file of htmlFiles) {
    const html = await fs.readFile(file, 'utf8');
    fileHtmlMap.set(file, html);
    fileIdsMap.set(file, extractIds(html));
  }

  const errors = [];
  let checkedCount = 0;

  for (const [file, html] of fileHtmlMap.entries()) {
    const relSource = path.relative(ROOT, file).replace(/\\/g, '/');
    const links = extractLinks(html);

    for (const { attr, url } of links) {
      if (!url || SKIP_PROTOCOLS.test(url)) continue;
      checkedCount++;

      // Pure #hash anchor on current page
      if (url.startsWith('#')) {
        const anchor = decodeURIComponent(url.slice(1));
        if (anchor && !fileIdsMap.get(file)?.has(anchor)) {
          errors.push(`[anchor] ${relSource}: missing local anchor "#${anchor}"`);
        }
        continue;
      }

      // Check base path prefix
      if (!url.startsWith(`${BASE}/`) && url !== BASE) {
        errors.push(
          `[base-path] ${relSource}: internal ${attr}="${url}" does not start with "${BASE}/"`
        );
        continue;
      }

      const [beforeHash, rawHash] = url.split('#');
      const pathname = beforeHash.split('?')[0];

      const targetFile = await resolveTargetFile(pathname);
      if (!targetFile) {
        errors.push(`[missing-target] ${relSource}: ${attr}="${url}" does not exist in dist/`);
        continue;
      }

      if (rawHash && targetFile.endsWith('.html')) {
        const anchor = decodeURIComponent(rawHash);
        const targetIds = fileIdsMap.get(targetFile);
        if (anchor && targetIds && !targetIds.has(anchor)) {
          errors.push(
            `[missing-anchor] ${relSource}: ${attr}="${url}" target "${path.relative(DIST_DIR, targetFile).replace(/\\/g, '/')}" has no id="${anchor}"`
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`check-links FAILED with ${errors.length} error(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `check-links OK: validated ${checkedCount} internal link/asset reference(s) across ${htmlFiles.length} HTML page(s).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
