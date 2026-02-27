import colors from 'picocolors';
import type { AuditReport, ScanReport } from './types.js';

export function printScanReport(report: ScanReport): void {
  console.log('');
  console.log(colors.bold('Skill Drift Report'));
  console.log(`Scanned: ${colors.gray(report.scannedPath)}`);
  if (report.gitRoot) {
    console.log(`Git root: ${colors.gray(report.gitRoot)}`);
  }
  console.log('');

  if (report.skills.length === 0) {
    console.log(colors.yellow('No SKILL.md files found'));
    console.log('');
    return;
  }

  // Print by status
  const byStatus = {
    stale: report.skills.filter((s) => s.status === 'stale'),
    unconfigured: report.skills.filter((s) => s.status === 'unconfigured'),
    untracked: report.skills.filter((s) => s.status === 'untracked'),
    fresh: report.skills.filter((s) => s.status === 'fresh'),
  };

  if (byStatus.stale.length > 0) {
    console.log(colors.red(`${colors.bold('● Stale')} (${byStatus.stale.length})`));
    for (const skill of byStatus.stale) {
      console.log(
        `  ${colors.red('→')} ${skill.name} ${colors.gray(`(${skill.daysSince} days, ${skill.commitCount} commits)`)}`
      );
      if (skill.changedFiles && skill.changedFiles.length > 0) {
        for (let i = 0; i < skill.changedFiles.length; i++) {
          const prefix = i === skill.changedFiles.length - 1 ? '└─' : '├─';
          console.log(`     ${prefix} ${colors.gray(skill.changedFiles[i])}`);
        }
      }
    }
    console.log('');
  }

  if (byStatus.unconfigured.length > 0) {
    console.log(
      colors.yellow(`${colors.bold('◆ Unconfigured')} (${byStatus.unconfigured.length})`)
    );
    for (const skill of byStatus.unconfigured) {
      const missing = skill.missingFields.join(', ');
      console.log(`  ${colors.yellow('→')} ${skill.name} ${colors.gray(`missing: ${missing}`)}`);
    }
    console.log('');
  }

  if (byStatus.untracked.length > 0) {
    console.log(colors.yellow(`${colors.bold('◆ Untracked')} (${byStatus.untracked.length})`));
    for (const skill of byStatus.untracked) {
      console.log(`  ${colors.yellow('→')} ${skill.name}`);
    }
    console.log('');
  }

  if (byStatus.fresh.length > 0) {
    console.log(colors.green(`${colors.bold('✓ Fresh')} (${byStatus.fresh.length})`));
    for (const skill of byStatus.fresh) {
      console.log(
        `  ${colors.green('→')} ${skill.name} ${colors.gray(`verified ${skill.verifiedAt}`)}`
      );
    }
    console.log('');
  }

  // Summary
  console.log(colors.bold('Summary'));
  console.log(`  Total:        ${report.summary.total}`);
  console.log(`  ${colors.green('Fresh')}:        ${report.summary.fresh}`);
  console.log(`  ${colors.red('Stale')}:        ${report.summary.stale}`);
  console.log(`  ${colors.yellow('Unconfigured')}: ${report.summary.unconfigured}`);
  console.log(`  ${colors.yellow('Untracked')}:    ${report.summary.untracked}`);
  console.log('');
}

export function printAuditReport(report: AuditReport): void {
  console.log('');
  console.log(colors.bold('Skill Audit Report'));
  console.log(`Audited: ${report.auditedSkills} skills with Claude`);
  console.log('');

  if (report.issues.length === 0) {
    console.log(colors.green('No issues found'));
    console.log('');
    return;
  }

  for (const issue of report.issues) {
    const statusColor =
      issue.status === 'ACCURATE'
        ? colors.green
        : issue.status === 'NEEDS_UPDATE'
          ? colors.yellow
          : colors.red;

    console.log(statusColor(`${colors.bold(issue.skillName)} — ${issue.status}`));

    if (issue.issues.length > 0) {
      console.log('  Issues:');
      for (const i of issue.issues) {
        console.log(`    • ${i}`);
      }
    }

    if (issue.recommendedChanges.length > 0) {
      console.log('  Recommended changes:');
      for (const change of issue.recommendedChanges) {
        console.log(`    • ${change}`);
      }
    }
    console.log('');
  }
}

export function jsonReportToString(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}
