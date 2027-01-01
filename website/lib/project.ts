import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isReleaseVersion, sortVersionsDescending } from './versions.mjs';

export type ProjectInfo = {
  version: string;
  latestRelease: string | null;
};

export function projectInfo(): ProjectInfo {
  const root = join(process.cwd(), '..', 'reference');
  const { version } = JSON.parse(readFileSync(join(root, 'api-index.json'), 'utf8'));
  const releases = readdirSync(join(root, 'docs', 'releases'))
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.slice(0, -3))
    .filter(isReleaseVersion);
  return { version, latestRelease: sortVersionsDescending(releases)[0] ?? null };
}
