import { execSync } from 'node:child_process';
import { GitError } from './errors.js';
import { parseIsoDate } from './parser.js';

export function getGitRoot(startPath: string): string | null {
  try {
    const result = execSync('git rev-parse --show-toplevel', {
      cwd: startPath,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return result.trim();
  } catch {
    return null;
  }
}

export function getCommitsSince(
  gitRoot: string,
  verifiedAt: string,
  covers: string[]
): { count: number; files: string[] } {
  if (!covers.length) {
    return { count: 0, files: [] };
  }

  const sinceDate = parseIsoDate(verifiedAt);
  if (!sinceDate) {
    return { count: 0, files: [] };
  }

  try {
    // Format: YYYY-MM-DD HH:MM:SS
    const sinceDateStr = sinceDate.toISOString().split('T')[0];
    const sinceArg = `${sinceDateStr} 00:00:00`;

    // Get commit hashes to count
    const commitOutput = execSync(
      `git log --since="${sinceArg}" --format="%H" -- ${covers.join(' ')}`,
      {
        cwd: gitRoot,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      }
    );

    const commits = commitOutput.trim().split('\n').filter(Boolean);
    const count = commits.length;

    // Get changed files (names only)
    const filesOutput = execSync(
      `git log --since="${sinceArg}" --name-only --format="" -- ${covers.join(' ')}`,
      {
        cwd: gitRoot,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      }
    );

    const files = filesOutput
      .trim()
      .split('\n')
      .filter(Boolean)
      .filter((f) => f.length > 0);

    // Unique files
    const uniqueFiles = Array.from(new Set(files));

    return {
      count,
      files: uniqueFiles.slice(0, 3),
    };
  } catch (error) {
    const err = error as NodeJS.ErrnoException & { stderr?: string };
    if (err.stderr?.includes('fatal:')) {
      throw new GitError(`Failed to query git history: ${err.stderr}`);
    }
    // If git command fails but we're in a git repo, assume no commits
    return { count: 0, files: [] };
  }
}

export function getDiffSince(gitRoot: string, verifiedAt: string, covers: string[]): string {
  if (!covers.length) {
    return '';
  }

  const sinceDate = parseIsoDate(verifiedAt);
  if (!sinceDate) {
    return '';
  }

  try {
    const sinceDateStr = sinceDate.toISOString().split('T')[0];
    const sinceArg = `${sinceDateStr} 00:00:00`;

    const output = execSync(`git log --since="${sinceArg}" -p --no-color -- ${covers.join(' ')}`, {
      cwd: gitRoot,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
      maxBuffer: 5 * 1024 * 1024, // 5MB
    });

    // Cap at 8000 chars for LLM consumption
    return output.slice(0, 8000);
  } catch {
    return '';
  }
}
