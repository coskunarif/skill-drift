import colors from 'picocolors';
import { isoDateToday, parseSkill, patchFrontmatter } from './parser.js';

export async function stampSkill(skillPath: string): Promise<void> {
  console.log('');
  console.log(colors.bold(`Stamping ${skillPath}`));

  try {
    parseSkill(skillPath);
    const today = isoDateToday();

    patchFrontmatter(skillPath, {
      verified_at: today,
    });

    console.log(colors.green(`✓ Bumped verified_at to ${today}`));
    console.log('');
  } catch (error) {
    console.error(colors.red(`Error: ${(error as Error).message}`));
    process.exit(1);
  }
}
