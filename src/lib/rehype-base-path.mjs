/**
 * Pure HAST / MDX-AST rehype plugin that prefixes root-relative `/...`
 * href and src attributes with the configured Astro `base` path.
 * Idempotent and zero external dependencies.
 */
const SKIP_PROTOCOLS = /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/|#)/i;
const HTML_LINK_TAGS = new Set(['a', 'img', 'source', 'link', 'video', 'audio']);

function normalizeBase(base = '') {
  if (!base || base === '/') return '';
  return '/' + base.replace(/^\/+|\/+$/g, '');
}

function prefixUrl(value, base) {
  if (typeof value !== 'string' || !value || !base) return value;
  if (SKIP_PROTOCOLS.test(value)) return value;
  if (!value.startsWith('/')) return value;
  if (
    value === base ||
    value.startsWith(`${base}/`) ||
    value.startsWith(`${base}#`) ||
    value.startsWith(`${base}?`)
  ) {
    return value;
  }
  return `${base}${value}`;
}

function walk(node, base) {
  if (!node || typeof node !== 'object') return;

  if (node.type === 'element' && node.properties) {
    if (typeof node.properties.href === 'string') {
      node.properties.href = prefixUrl(node.properties.href, base);
    }
    if (typeof node.properties.src === 'string') {
      node.properties.src = prefixUrl(node.properties.src, base);
    }
  } else if (
    (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
    typeof node.name === 'string' &&
    HTML_LINK_TAGS.has(node.name) &&
    Array.isArray(node.attributes)
  ) {
    for (const attr of node.attributes) {
      if (
        attr &&
        attr.type === 'mdxJsxAttribute' &&
        (attr.name === 'href' || attr.name === 'src') &&
        typeof attr.value === 'string'
      ) {
        attr.value = prefixUrl(attr.value, base);
      }
    }
  }

  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      walk(child, base);
    }
  }
}

export default function rehypeBasePath(options = {}) {
  const base = normalizeBase(options.base);
  return function transform(tree) {
    if (!base) return tree;
    walk(tree, base);
    return tree;
  };
}
