import { dirname, resolve } from 'node:path';
import { getCommitsSince, getGitRoot } from './git.js';
import { daysBetween, parseIsoDate, parseSkill } from './parser.js';
import type { ScanReport, SkillResult } from './types.js';
import { findSkillFiles } from './walker.js';

export async function scanSkills(rootPath: string): Promise<ScanReport> {
  const resolvedPath = resolve(rootPath);
  const skillPaths = findSkillFiles(resolvedPath);
  const gitRootResult = getGitRoot(resolvedPath);
  const gitRoot = gitRootResult ?? undefined;

  const skills: SkillResult[] = [];

  for (const skillPath of skillPaths) {
    const skillDir = dirname(skillPath);
    let result: SkillResult;

    try {
      const parsed = parseSkill(skillPath);
      const { name = 'unknown', verified_at, covers = [] } = parsed.frontmatter;

      const missingFields: string[] = [];

      // Check for missing fields
      if (!verified_at) {
        missingFields.push('verified_at');
      }

      if (!covers || covers.length === 0) {
        missingFields.push('covers');
      }

      // Determine status
      let status: SkillResult['status'] = 'fresh';
      let daysSince: number | undefined;
      let commitCount: number | undefined;
      let changedFiles: string[] | undefined;

      if (missingFields.length > 0) {
        if (!verified_at) {
          status = 'untracked';
        } else if (covers.length === 0) {
          status = 'unconfigured';
        } else {
          status = 'unconfigured';
        }
      } else if (!gitRoot) {
        // No git repo: benefit of doubt
        status = 'fresh';
      } else if (verified_at && covers.length > 0) {
        // Check git history
        const verifiedDate = parseIsoDate(verified_at);
        if (verifiedDate) {
          const today = new Date();
          daysSince = daysBetween(verifiedDate, today);

          const { count, files } = getCommitsSince(gitRoot, verified_at, covers);
          commitCount = count;
          changedFiles = files;

          status = count > 0 ? 'stale' : 'fresh';
        }
      }

      result = {
        status,
        skillPath,
        skillDir,
        name,
        verifiedAt: verified_at,
        daysSince,
        commitCount,
        changedFiles,
        missingFields,
      };
    } catch (_error) {
      // Parse error: untracked
      result = {
        status: 'untracked',
        skillPath,
        skillDir,
        name: 'error-parsing',
        missingFields: ['all'],
      };
    }

    skills.push(result);
  }

  // Sort: stale → unconfigured → untracked → fresh
  const statusOrder = { stale: 0, unconfigured: 1, untracked: 2, fresh: 3 };
  skills.sort((a, b) => statusOrder[a.status] - statusOrder[b.status]);

  const summary = {
    total: skills.length,
    fresh: skills.filter((s) => s.status === 'fresh').length,
    stale: skills.filter((s) => s.status === 'stale').length,
    unconfigured: skills.filter((s) => s.status === 'unconfigured').length,
    untracked: skills.filter((s) => s.status === 'untracked').length,
  };

  return {
    skills,
    summary,
    scannedPath: resolvedPath,
    gitRoot,
  };
}
