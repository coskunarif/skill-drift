import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { InvalidPathError } from './errors.js';

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.turbo',
  'coverage',
  '.venv',
  'venv',
  '.env',
  'env',
  '__pycache__',
  '.pytest_cache',
  '.tox',
]);

export function findSkillFiles(rootPath: string): string[] {
  let stat: ReturnType<typeof statSync>;
  try {
    stat = statSync(rootPath);
  } catch (_error) {
    throw new InvalidPathError(rootPath);
  }

  if (!stat.isDirectory()) {
    throw new InvalidPathError(`${rootPath} is not a directory`);
  }

  const results: string[] = [];

  function walk(dir: string): void {
    try {
      const entries = readdirSync(dir, { withFileTypes: true });

      for (const entry of entries) {
        if (SKIP_DIRS.has(entry.name)) {
          continue;
        }

        const fullPath = join(dir, entry.name);

        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.name === 'SKILL.md') {
          results.push(fullPath);
        }
      }
    } catch (_error) {
      // Skip directories we can't read
    }
  }

  walk(rootPath);
  return results.sort();
}
