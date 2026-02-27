export class SkillDriftError extends Error {
  public readonly code: string;
  public readonly cause?: Error;

  constructor(message: string, code: string, cause?: Error) {
    super(message);
    this.name = 'SkillDriftError';
    this.code = code;
    this.cause = cause;
    Object.setPrototypeOf(this, SkillDriftError.prototype);
  }
}

export class GitError extends SkillDriftError {
  constructor(message: string, cause?: Error) {
    super(message, 'GIT_ERROR', cause);
    this.name = 'GitError';
    Object.setPrototypeOf(this, GitError.prototype);
  }
}

export class NoGitRepoError extends SkillDriftError {
  constructor(path: string) {
    super(`No git repository found at or above ${path}`, 'NO_GIT_REPO');
    this.name = 'NoGitRepoError';
    Object.setPrototypeOf(this, NoGitRepoError.prototype);
  }
}

export class ParseError extends SkillDriftError {
  constructor(path: string, cause?: Error) {
    super(`Failed to parse SKILL.md at ${path}`, 'PARSE_ERROR', cause);
    this.name = 'ParseError';
    Object.setPrototypeOf(this, ParseError.prototype);
  }
}

export class FileNotFoundError extends SkillDriftError {
  constructor(path: string) {
    super(`File not found: ${path}`, 'FILE_NOT_FOUND');
    this.name = 'FileNotFoundError';
    Object.setPrototypeOf(this, FileNotFoundError.prototype);
  }
}

export class InvalidPathError extends SkillDriftError {
  constructor(path: string) {
    super(`Invalid path: ${path}`, 'INVALID_PATH');
    this.name = 'InvalidPathError';
    Object.setPrototypeOf(this, InvalidPathError.prototype);
  }
}
