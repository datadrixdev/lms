export const BASE_PATH = "/lms";

/**
 * Prefix an internal LMS path with the Next.js basePath (`/lms`) for places
 * Next.js does not auto-prefix (native fetch, img/iframe src, window.location,
 * and external route redirects).
 */
export function withBasePath(path: string): string {
  if (!path) return BASE_PATH;
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:")
  ) {
    return path;
  }
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`) || path.startsWith(`${BASE_PATH}?`)) {
    return path;
  }
  return `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
