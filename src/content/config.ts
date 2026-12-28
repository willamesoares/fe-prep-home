import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { TAGS, DIFFICULTIES, TAG_PATTERN, GITHUB_HANDLE_PATTERN } from '@/lib/constants';

const questions = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content' }),
  schema: z.object({
    title: z.string().min(1).max(200),
    tags: z.array(z.string().min(1).max(30).regex(TAG_PATTERN)).min(1),
    difficulty: z.enum(DIFFICULTIES),
    author: z.string().optional(),
    reviewedBy: z.array(z.string().regex(GITHUB_HANDLE_PATTERN)).optional(),
  }),
});

export const collections = { questions };

export { TAGS, DIFFICULTIES };
