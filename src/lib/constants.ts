export const TAGS = [
  'react',
  'js',
  'css',
  'html',
  'typescript',
  'performance',
  'state-management',
  'architecture',
  'design-patterns',
  'testing',
  'algorithm',
  'a11y',
  'tooling',
  'security',
  'system-design',
] as const;

export type Tag = (typeof TAGS)[number];

const TAG_LABELS: Record<Tag, string> = {
  react: 'React',
  js: 'JavaScript',
  css: 'CSS',
  html: 'HTML',
  typescript: 'TypeScript',
  performance: 'Performance',
  'state-management': 'State management',
  architecture: 'Architecture',
  'design-patterns': 'Design patterns',
  testing: 'Testing',
  algorithm: 'Algorithms',
  a11y: 'Accessibility',
  tooling: 'Tooling',
  security: 'Security',
  'system-design': 'System design',
};

export function tagLabel(tag: string): string {
  return TAG_LABELS[tag as Tag] ?? tag;
}

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const REVIEW_STATUSES = ['reviewed', 'unreviewed'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export function reviewStatus(reviewedBy: readonly string[] | undefined): ReviewStatus {
  return reviewedBy && reviewedBy.length > 0 ? 'reviewed' : 'unreviewed';
}

export const GITHUB_HANDLE_PATTERN = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i;

export const TAG_PATTERN = /^[a-z0-9-]+$/;

export function normalizeTag(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, '-');
}
