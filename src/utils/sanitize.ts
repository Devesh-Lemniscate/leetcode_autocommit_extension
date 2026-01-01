/**
 * Filename sanitization utilities
 */

/**
 * Sanitizes a problem title for use as a filename
 * - Replaces spaces with underscores
 * - Removes special characters except underscores and hyphens
 * - Preserves capitalization
 */
export function sanitizeFilename(title: string): string {
  return title
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "");
}

/**
 * Extracts problem slug from LeetCode URL
 * Example: https://leetcode.com/problems/two-sum/ -> "two-sum"
 */
export function extractProblemSlug(url: string): string | null {
  const match = url.match(/\/problems\/([a-z0-9-]+)/i);
  return match ? match[1].toLowerCase() : null;
}
