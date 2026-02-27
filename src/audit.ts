import colors from 'picocolors';
import { getDiffSince } from './git.js';
import { parseSkill } from './parser.js';
import { scanSkills } from './scan.js';
import type { AuditIssue, AuditReport } from './types.js';

export interface AuditOptions {
  'api-key'?: string;
  model?: string;
}

interface ClaudeResponse {
  content: Array<{
    type: string;
    text: string;
  }>;
}

export async function auditSkills(rootPath: string, options: AuditOptions): Promise<AuditReport> {
  // Run scan first
  console.log('');
  console.log(colors.bold('Running skill drift scan...'));
  const scanReport = await scanSkills(rootPath);

  // Filter stale skills
  const staleSkills = scanReport.skills.filter((s) => s.status === 'stale');

  if (staleSkills.length === 0) {
    console.log(colors.green('✓ No stale skills to audit'));
    console.log('');
    return {
      scanReport,
      auditedSkills: 0,
      issues: [],
    };
  }

  // Check for API key
  const apiKey = options['api-key'] || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not provided. Set env var or use --api-key flag');
  }

  // Lazy import SDK
  const { Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey });

  const model = options.model || 'claude-haiku-4-5';
  const issues: AuditIssue[] = [];

  console.log('');
  console.log(colors.bold(`Auditing ${staleSkills.length} stale skill(s) with ${model}...`));
  console.log('');

  for (const skill of staleSkills) {
    try {
      console.log(`  ${colors.gray('→')} ${skill.name}...`);

      const parsed = parseSkill(skill.skillPath);
      const { description = '' } = parsed.frontmatter;

      // Get diff
      const diff = getDiffSince(
        scanReport.gitRoot!,
        skill.verifiedAt!,
        parsed.frontmatter.covers || []
      );

      const prompt = `You are reviewing an AI agent skill file. A skill describes how to work with a codebase.

Current skill:
Name: ${skill.name}
Description: ${description}

Recent changes in covered files (since ${skill.verifiedAt}):
\`\`\`
${diff || '(No changes found)'}
\`\`\`

Analyze the skill and recent changes. Respond with JSON:
{
  "status": "ACCURATE" | "NEEDS_UPDATE" | "UNCLEAR",
  "issues": [
    "Issue 1",
    "Issue 2"
  ],
  "recommendedChanges": [
    "Suggestion 1",
    "Suggestion 2"
  ]
}

Be concise. Status: ACCURATE if skill is still correct, NEEDS_UPDATE if content is outdated, UNCLEAR if hard to tell from diffs.`;

      const response = (await client.messages.create({
        model,
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      })) as ClaudeResponse;

      const textContent = response.content.find((c) => c.type === 'text');
      if (!textContent || textContent.type !== 'text') {
        throw new Error('No text response from Claude');
      }

      let parsedResponse: {
        status?: 'ACCURATE' | 'NEEDS_UPDATE' | 'UNCLEAR';
        issues?: string[];
        recommendedChanges?: string[];
      };
      try {
        // Extract JSON from response (Claude might include markdown code block)
        const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedResponse = JSON.parse(jsonMatch[0]);
        } else {
          parsedResponse = JSON.parse(textContent.text);
        }
      } catch {
        throw new Error(`Failed to parse Claude response: ${textContent.text}`);
      }

      issues.push({
        skillPath: skill.skillPath,
        skillName: skill.name,
        status: parsedResponse.status || 'UNCLEAR',
        issues: parsedResponse.issues || [],
        recommendedChanges: parsedResponse.recommendedChanges || [],
      });
    } catch (error) {
      console.error(colors.red(`    Error auditing ${skill.name}: ${(error as Error).message}`));
    }
  }

  console.log('');

  return {
    scanReport,
    auditedSkills: staleSkills.length,
    issues,
  };
}
