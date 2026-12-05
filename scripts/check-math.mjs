import fs from 'node:fs/promises';
import path from 'node:path';
import katex from 'katex';

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

const CONTROL_CHAR_RE = /[\t\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;
const SETEXT_LINE_RE = /^\s*(?:=+|-+)\s*$/m;

async function walkFiles(dir) {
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
      files.push(...(await walkFiles(full)));
    } else if (ent.name.endsWith('.md') || ent.name.endsWith('.mdx')) {
      files.push(full);
    }
  }
  return files;
}

function stripNonMathZones(raw) {
  // Remove frontmatter
  let text = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
  // Remove fenced code blocks (``` or ~~~)
  text = text.replace(/^([`~]{3,})[^\n]*\r?\n[\s\S]*?^\1\s*$/gm, '');
  // Remove MDX import/export lines
  text = text.replace(/^(?:import|export)\s+.*$/gm, '');
  // Remove inline code spans (`...` or ``...``)
  text = text.replace(/(`+)([\s\S]*?)\1/g, '');
  return text;
}

function extractMathBlocks(text) {
  const blocks = [];
  // 1. Extract display math $$...$$
  const withoutDisplay = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, expr) => {
    blocks.push({ mode: 'display', expr });
    return ' ';
  });

  // 2. Extract inline math $...$ (ignoring escaped \$)
  const lines = withoutDisplay.split(/\r?\n/);
  for (const line of lines) {
    let i = 0;
    while (i < line.length) {
      if (line[i] === '\\' && line[i + 1] === '$') {
        i += 2;
        continue;
      }
      if (line[i] === '$') {
        let j = i + 1;
        let found = -1;
        while (j < line.length) {
          if (line[j] === '\\' && line[j + 1] === '$') {
            j += 2;
            continue;
          }
          if (line[j] === '$') {
            found = j;
            break;
          }
          j++;
        }
        if (found !== -1) {
          const expr = line.slice(i + 1, found);
          if (expr.trim().length > 0) {
            blocks.push({ mode: 'inline', expr });
          }
          i = found + 1;
          continue;
        }
      }
      i++;
    }
  }

  return blocks;
}

async function main() {
  const files = await walkFiles(CONTENT_DIR);
  const errors = [];
  let formulaCount = 0;

  for (const file of files) {
    const relPath = path.relative(ROOT, file).replace(/\\/g, '/');
    const raw = await fs.readFile(file, 'utf8');
    const clean = stripNonMathZones(raw);
    const blocks = extractMathBlocks(clean);

    for (const block of blocks) {
      formulaCount++;
      const preview = block.expr.trim().replace(/\s+/g, ' ').slice(0, 72);

      if (block.mode === 'display' && SETEXT_LINE_RE.test(block.expr)) {
        errors.push(
          `[setext-line] ${relPath}: display math contains standalone "=" or "-" line ("${preview}")`
        );
      }

      if (CONTROL_CHAR_RE.test(block.expr)) {
        errors.push(
          `[control-char] ${relPath}: math contains raw tab or ASCII control character ("${preview}")`
        );
      }

      try {
        katex.renderToString(block.expr, {
          displayMode: block.mode === 'display',
          throwOnError: true,
          strict: 'error',
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`[katex] ${relPath}: ${msg} in "${preview}"`);
      }
    }
  }

  if (errors.length > 0) {
    console.error(`check-math FAILED with ${errors.length} error(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `check-math OK: compiled ${formulaCount} formula(s) across ${files.length} content file(s).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
