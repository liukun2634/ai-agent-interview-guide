import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src', 'content');
const DIAGRAMS_DIR = path.join(ROOT, 'src', 'components', 'diagrams');
const COLLECTIONS = ['guides', 'knowledge', 'questions', 'cases'];

const PLACEHOLDER_RE = /\b(?:TODO|TBD)\b|Coming Soon|待补充|占位/i;
const BOILERPLATE_RE = /概念核验|内容核对|核验日期|AI\s*辅助制作/i;
const POSTMORTEM_RE = /^PM-0[1-8]$/;

async function walkFiles(dir, exts) {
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
      files.push(...(await walkFiles(full, exts)));
    } else if (exts.some((ext) => ent.name.endsWith(ext))) {
      files.push(full);
    }
  }
  return files;
}

function unquote(val) {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseInlineArray(raw) {
  const inner = raw.slice(1, -1).trim();
  if (!inner) return [];
  const items = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      if (ch === quote && inner[i - 1] !== '\\') {
        quote = null;
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      if (cur.trim()) items.push(unquote(cur));
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) items.push(unquote(cur));
  return items;
}

function stripYamlComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd();
    }
  }
  return line;
}

function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: source };

  const yaml = match[1];
  const body = match[2];
  const data = {};
  const lines = yaml.split(/\r?\n/);

  let currentArrayKey = null;
  for (const rawLine of lines) {
    const line = stripYamlComment(rawLine);
    if (!line.trim()) continue;

    const listMatch = line.match(/^\s+-\s+(.+)$/);
    if (listMatch && currentArrayKey) {
      if (!Array.isArray(data[currentArrayKey])) data[currentArrayKey] = [];
      data[currentArrayKey].push(unquote(listMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();
      if (val === '') {
        currentArrayKey = key;
        data[key] = [];
      } else if (val.startsWith('[') && val.endsWith(']')) {
        currentArrayKey = null;
        data[key] = parseInlineArray(val);
      } else {
        currentArrayKey = null;
        data[key] = unquote(val);
      }
    }
  }

  return { data, body };
}

function stripFencedCode(body) {
  return body.replace(/^([`~]{3,})[^\n]*\r?\n[\s\S]*?^\1\s*$/gm, '');
}

async function main() {
  const errors = [];
  const collectionIds = Object.fromEntries(COLLECTIONS.map((c) => [c, new Set()]));
  const parsedDocs = [];

  for (const col of COLLECTIONS) {
    const colDir = path.join(CONTENT_DIR, col);
    const files = await walkFiles(colDir, ['.md', '.mdx']);
    for (const file of files) {
      const rel = path.relative(colDir, file).replace(/\\/g, '/');
      const id = rel.replace(/\.mdx?$/, '');
      collectionIds[col].add(id);

      const raw = await fs.readFile(file, 'utf8');
      const { data, body } = parseFrontmatter(raw);
      parsedDocs.push({
        col,
        id,
        relPath: path.relative(ROOT, file).replace(/\\/g, '/'),
        data,
        body,
      });
    }
  }

  for (const doc of parsedDocs) {
    const { data, body, relPath } = doc;
    const prose = stripFencedCode(body);

    // 1. Cross-reference checks
    const checkRefs = (field, targetCol) => {
      const refs = Array.isArray(data[field]) ? data[field] : [];
      for (const ref of refs) {
        if (!collectionIds[targetCol].has(ref)) {
          errors.push(
            `[cross-ref] ${relPath}: ${field} references missing ${targetCol} entry "${ref}"`
          );
        }
      }
    };
    checkRefs('relatedKnowledge', 'knowledge');
    checkRefs('relatedQuestions', 'questions');
    checkRefs('relatedCases', 'cases');

    const postmortems = Array.isArray(data.postmortems) ? data.postmortems : [];
    for (const pm of postmortems) {
      if (!POSTMORTEM_RE.test(pm)) {
        errors.push(
          `[postmortem] ${relPath}: invalid postmortem ID "${pm}" (expected PM-01..PM-08)`
        );
      }
    }

    // 2. Banned placeholders in frontmatter title/summary and prose
    const metaCheck = `${data.title ?? ''} ${data.summary ?? ''}`;
    const phMeta = metaCheck.match(PLACEHOLDER_RE);
    if (phMeta) {
      errors.push(`[placeholder] ${relPath}: frontmatter contains "${phMeta[0]}"`);
    }
    const phBody = prose.match(PLACEHOLDER_RE);
    if (phBody) {
      errors.push(`[placeholder] ${relPath}: body contains "${phBody[0]}"`);
    }

    // 3. Banned maintenance boilerplate
    const bpMatch = prose.match(BOILERPLATE_RE);
    if (bpMatch) {
      errors.push(
        `[boilerplate] ${relPath}: banned maintenance marker "${bpMatch[0]}"`
      );
    }

    // 4. <Callout> density cap (<= 3 per MDX)
    const callouts = prose.match(/<Callout\b/g) ?? [];
    if (callouts.length > 3) {
      errors.push(
        `[callout-limit] ${relPath}: found ${callouts.length} <Callout> blocks (max 3)`
      );
    }

    // 5. <RubricMatrix> allowed only in system-design pages
    if (/<RubricMatrix\b/.test(prose)) {
      const allowed =
        relPath.startsWith('src/content/questions/system-design/') ||
        relPath.startsWith('src/content/knowledge/08-system-design/');
      if (!allowed) {
        errors.push(
          `[rubric-scope] ${relPath}: <RubricMatrix> is only allowed in questions/system-design/ or knowledge/08-system-design/`
        );
      }
    }
  }

  // 6. SVG diagrams hygiene check
  const diagramFiles = await walkFiles(DIAGRAMS_DIR, ['.astro']);
  for (const file of diagramFiles) {
    const relPath = path.relative(ROOT, file).replace(/\\/g, '/');
    const src = await fs.readFile(file, 'utf8');
    if (!/<svg\b[\s\S]*?\bviewBox\s*=/.test(src)) {
      errors.push(`[diagram] ${relPath}: missing <svg viewBox="...">`);
    }
    if (/<foreignObject\b/i.test(src)) {
      errors.push(`[diagram] ${relPath}: <foreignObject> is strictly forbidden`);
    }
  }

  if (errors.length > 0) {
    console.error(`check-content FAILED with ${errors.length} error(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `check-content OK: verified ${parsedDocs.length} content file(s) and ${diagramFiles.length} diagram component(s).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
