/** null / missing = all visible; empty array = hide all. */
export function isSymptomVisible(
  id: string,
  visibleSymptomIds: string[] | null | undefined,
): boolean {
  if (visibleSymptomIds == null) return true;
  return visibleSymptomIds.includes(id);
}
