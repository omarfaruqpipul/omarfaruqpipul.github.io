/** Content schemas for Markdown frontmatter. Extend shared fields here to make them
 * available to both articles and projects. User-editable examples live in each Markdown file.
 */
import { defineCollection } from 'astro:content';
import { z } from 'zod';
import { glob } from 'astro/loaders';
import { resourceLinkSchema, resumeOverrideSchema, customDetailSchema } from './lib/schemas';

const shared = {
  title: z.string(),
  description: z.string(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  sample: z.boolean().default(false),
  links: z.array(resourceLinkSchema).default([]),
  resume: resumeOverrideSchema,
};
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      ...shared,
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      cover: image().optional(),
      coverAlt: z.string().optional(),
    }),
});
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      ...shared,
      order: z.number().default(99),
      year: z.string(),
      category: z.string(),
      // Use none until a real cover image is available; example artwork is opt-in.
      visual: z.enum(['none', 'notes', 'orbit', 'signal']).default('none'),
      cover: image().optional(),
      coverAlt: z.string().optional(),
      role: z.string(),
      status: z.string(),
      // Optional card details also appear on the case-study page.
      team: z.string().optional(),
      period: z.string().optional(),
      contributions: z.array(z.string()).default([]),
      outcomes: z.array(z.string()).default([]),
      details: z.array(customDetailSchema).default([]),
      demo: z.url({ protocol: /^https$/ }).optional(),
      repository: z.url({ protocol: /^https$/ }).optional(),
    }),
});
export const collections = { blog, projects };
