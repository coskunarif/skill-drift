#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import colors from 'picocolors';
import { auditSkills } from './audit.js';
import { SkillDriftError } from './errors.js';
import { initSkill } from './init.js';
import { jsonReportToString, printAuditReport, printScanReport } from './reporter.js';
import { scanSkills } from './scan.js';
import { stampSkill } from './stamp.js';

const args = process.argv.slice(2);
const command = args[0];
const path = args[1] || '.';

interface Flags {
  json?: boolean;
  'api-key'?: string;
  model?: string;
  help?: boolean;
  version?: boolean;
}

function parseFlags(): Flags {
  const flags: Flags = {};
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--json') {
      flags.json = true;
    } else if (arg === '--help') {
      flags.help = true;
    } else if (arg === '--version') {
      flags.version = true;
    } else if (arg.startsWith('--api-key=')) {
      flags['api-key'] = arg.split('=')[1];
    } else if (arg.startsWith('--model=')) {
      flags.model = arg.split('=')[1];
    }
  }
  return flags;
}

function printHelp(): void {
  console.log(`
${colors.bold('skill-drift')} — Detect stale AI agent skills

${colors.bold('Usage')}
  ${colors.cyan('npx skill-drift <command> [path] [flags]')}

${colors.bold('Commands')}
  ${colors.cyan('scan [path]')}      Detect stale skills (no LLM)
  ${colors.cyan('audit [path]')}     Scan + Claude semantic review
  ${colors.cyan('init <skill-path>')} Add verified_at + covers to SKILL.md
  ${colors.cyan('stamp <skill-path>')} Bump verified_at to today
  ${colors.cyan('--help')}            Show this message
  ${colors.cyan('--version')}         Show version

${colors.bold('Examples')}
  ${colors.gray('# Scan current directory')}
  npx skill-drift scan

  ${colors.gray('# Scan with JSON output')}
  npx skill-drift scan ~/projects --json

  ${colors.gray('# Audit with Claude')}
  ANTHROPIC_API_KEY=sk-ant-... npx skill-drift audit ~/projects

  ${colors.gray('# Initialize a new skill')}
  npx skill-drift init ./SKILL.md

  ${colors.gray('# Confirm a skill is fresh')}
  npx skill-drift stamp ./SKILL.md

${colors.bold('Metadata')}
  Add these fields to your SKILL.md frontmatter:
  
  verified_at: 2026-02-27        # ISO date
  covers:                         # Git-root-relative globs
    - "src/**/*.ts"
    - "lib/**/*.ts"

`);
}

async function main(): Promise<void> {
  try {
    const flags = parseFlags();

    if (flags.help || !command || command === '--help') {
      printHelp();
      return;
    }

    if (flags.version || command === '--version') {
      // Read from package.json at runtime
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = dirname(__filename);
      const pkgPath = join(__dirname, '..', 'package.json');
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
      console.log(pkg.version);
      return;
    }

    if (command === 'scan') {
      const report = await scanSkills(path);

      if (flags.json) {
        console.log(jsonReportToString(report));
      } else {
        printScanReport(report);
      }

      // Exit with 1 if stale or unconfigured skills
      if (report.summary.stale > 0 || report.summary.unconfigured > 0) {
        process.exit(1);
      }
      return;
    }

    if (command === 'audit') {
      const report = await auditSkills(path, {
        'api-key': flags['api-key'] || '',
        model: flags.model,
      });

      printScanReport(report.scanReport);
      printAuditReport(report);

      // Exit with 1 if issues
      if (report.issues.some((i) => i.status === 'NEEDS_UPDATE')) {
        process.exit(1);
      }
      return;
    }

    if (command === 'init') {
      if (!path || path === '.') {
        console.error(colors.red('Error: init requires a skill path argument'));
        process.exit(1);
      }
      await initSkill(path);
      return;
    }

    if (command === 'stamp') {
      if (!path || path === '.') {
        console.error(colors.red('Error: stamp requires a skill path argument'));
        process.exit(1);
      }
      await stampSkill(path);
      return;
    }

    console.error(colors.red(`Unknown command: ${command}`));
    console.log('Run with --help for usage');
    process.exit(1);
  } catch (error) {
    if (error instanceof SkillDriftError) {
      console.error(colors.red(`${error.name}: ${error.message}`));
      process.exit(1);
    }

    if (error instanceof Error) {
      console.error(colors.red(`Error: ${error.message}`));
      if (process.env.DEBUG) {
        console.error(error.stack);
      }
      process.exit(1);
    }

    throw error;
  }
}

main();
