/**
 * Escapes characters that have a special meaning in regular expressions (Step 132).
 * Without this, a search for "a.*" or "(" would be treated as a pattern — or crash the query —
 * and a malicious pattern could make MongoDB do very slow work (ReDoS).
 */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
