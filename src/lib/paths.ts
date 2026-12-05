export const SITE_ORIGIN = 'https://liukun2634.github.io';
export const BASE_PATH = '/ai-agent-interview-guide';

const EXTERNAL_OR_HASH = /^(?:https?:|mailto:|tel:|data:|javascript:|\/\/|#)/i;
const FILE_EXT_PATTERN = /\.[a-z0-9]{1,8}$/i;

/**
 * Idempotently prefix an internal path with BASE_PATH while preserving
 * query strings and #hash anchors, and enforcing trailing slashes on page routes.
 */
export function withBase(path: string): string {
  if (!path) return `${BASE_PATH}/`;
  if (EXTERNAL_OR_HASH.test(path)) return path;

  const splitIdx = path.search(/[?#]/);
  const rawPathname = splitIdx === -1 ? path : path.slice(0, splitIdx);
  const suffix = splitIdx === -1 ? '' : path.slice(splitIdx);

  let pathname = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;

  const alreadyPrefixed =
    pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`);

  if (!alreadyPrefixed) {
    pathname = pathname === '/' ? `${BASE_PATH}/` : `${BASE_PATH}${pathname}`;
  }

  if (!pathname.endsWith('/') && !FILE_EXT_PATTERN.test(pathname)) {
    pathname = `${pathname}/`;
  }

  return `${pathname}${suffix}`;
}

/**
 * Remove BASE_PATH from a path so comparisons against route patterns are clean.
 */
export function stripBase(path: string): string {
  if (!path) return '/';
  const splitIdx = path.search(/[?#]/);
  const rawPathname = splitIdx === -1 ? path : path.slice(0, splitIdx);
  const suffix = splitIdx === -1 ? '' : path.slice(splitIdx);

  let pathname = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;
  if (pathname === BASE_PATH) {
    pathname = '/';
  } else if (pathname.startsWith(`${BASE_PATH}/`)) {
    pathname = pathname.slice(BASE_PATH.length);
  }

  return `${pathname}${suffix}`;
}

/**
 * Build an absolute canonical URL for SEO / OpenGraph metadata.
 */
export function canonicalUrl(
  path: string,
  site: string | URL = SITE_ORIGIN
): string {
  return new URL(withBase(path), site).toString();
}

export function entryHref(
  collection: 'guides' | 'knowledge' | 'questions' | 'cases',
  id: string
): string {
  return withBase(`/${collection}/${id}/`);
}
