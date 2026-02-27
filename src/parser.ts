import { readFileSync, writeFileSync } from 'node:fs';
import matter from 'gray-matter';
import { FileNotFoundError, ParseError } from './errors.js';
import type { SkillFrontmatter } from './types.js';

export interface ParsedSkill {
  frontmatter: SkillFrontmatter;
  content: string;
}

export function parseSkill(skillPath: string): ParsedSkill {
  try {
    const fileContent = readFileSync(skillPath, 'utf-8');
    const { data, content } = matter(fileContent);

    return {
      frontmatter: data as SkillFrontmatter,
      content: content.trim(),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new FileNotFoundError(skillPath);
    }
    throw new ParseError(skillPath, error as Error);
  }
}

export function patchFrontmatter(skillPath: string, updates: Partial<SkillFrontmatter>): void {
  try {
    const fileContent = readFileSync(skillPath, 'utf-8');
    const { data, content } = matter(fileContent);

    const mergedData = {
      ...data,
      ...updates,
    };

    const result = matter.stringify(content, mergedData);
    writeFileSync(skillPath, result, 'utf-8');
  } catch (error) {
    throw new ParseError(skillPath, error as Error);
  }
}

export function isoDateToday(): string {
  const today = new Date();
  const year = today.getUTCFullYear();
  const month = String(today.getUTCMonth() + 1).padStart(2, '0');
  const date = String(today.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

export function parseIsoDate(dateStr?: string): Date | null {
  if (!dateStr) {
    return null;
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return d;
}

export function daysBetween(from: Date, to: Date): number {
  const diffMs = to.getTime() - from.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}
