/** The first documentation version that is eligible for an archived snapshot. */
export const MIN_ARCHIVED_VERSION = '0.10.0';

export function isReleaseVersion(value) {
  return /^\d+\.\d+\.\d+$/.test(value);
}

export function compareVersions(left, right) {
  const a = left.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const b = right.split('.').map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

export function isArchivedVersion(value) {
  return isReleaseVersion(value) && compareVersions(value, MIN_ARCHIVED_VERSION) >= 0;
}

export function sortVersionsDescending(values) {
  return [...values].sort((left, right) => compareVersions(right, left));
}
