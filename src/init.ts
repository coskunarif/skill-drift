import colors from 'picocolors';
import { isoDateToday, parseSkill, patchFrontmatter } from './parser.js';

export async function initSkill(skillPath: string): Promise<void> {
  console.log('');
  console.log(colors.bold(`Initializing ${skillPath}`));

  try {
    const parsed = parseSkill(skillPath);
    const { verified_at, covers } = parsed.frontmatter;

    if (verified_at && covers && covers.length > 0) {
      console.log(colors.blue('✓ Already initialized:'));
      console.log(`  verified_at: ${verified_at}`);
      console.log(`  covers: ${covers.join(', ')}`);
      console.log('');
      return;
    }

    // Patch missing fields
    const updates: Record<string, string | string[]> = {};
    const logUpdates: Record<string, string | string[]> = {};

    if (!verified_at) {
      const today = isoDateToday();
      updates.verified_at = today;
      logUpdates.verified_at = today;
    }

    if (!covers || covers.length === 0) {
      const newCovers = ['src/**/*.ts'];
      updates.covers = newCovers;
      logUpdates.covers = newCovers;
    }

    patchFrontmatter(skillPath, updates as Partial<Record<string, any>>);

    console.log(colors.green('✓ Updated frontmatter:'));
    if (logUpdates.verified_at && typeof logUpdates.verified_at === 'string') {
      console.log(`  verified_at: ${logUpdates.verified_at}`);
    }
    if (logUpdates.covers && Array.isArray(logUpdates.covers)) {
      console.log(`  covers: ${logUpdates.covers.join(', ')}`);
    }
    console.log(colors.yellow('\n⚠ Please review and customize the covers glob patterns'));
    console.log('');
  } catch (error) {
    console.error(colors.red(`Error: ${(error as Error).message}`));
    process.exit(1);
  }
}
