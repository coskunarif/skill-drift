export type SkillStatus = 'fresh' | 'stale' | 'unconfigured' | 'untracked';

export interface SkillFrontmatter {
  name: string;
  description: string;
  version?: string;
  tags?: string[];
  'allowed-tools'?: string;
  verified_at?: string;
  covers?: string[];
}

export interface SkillResult {
  status: SkillStatus;
  skillPath: string;
  skillDir: string;
  name: string;
  verifiedAt?: string;
  daysSince?: number;
  commitCount?: number;
  changedFiles?: string[];
  missingFields: string[];
}

export interface ScanReport {
  skills: SkillResult[];
  summary: {
    total: number;
    fresh: number;
    stale: number;
    unconfigured: number;
    untracked: number;
  };
  scannedPath: string;
  gitRoot?: string;
}

export interface AuditIssue {
  skillPath: string;
  skillName: string;
  status: 'ACCURATE' | 'NEEDS_UPDATE' | 'UNCLEAR';
  issues: string[];
  recommendedChanges: string[];
}

export interface AuditReport {
  scanReport: ScanReport;
  auditedSkills: number;
  issues: AuditIssue[];
}
