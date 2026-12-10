/** Server/build-only content gateway. Edit the commented files in src/data/.
 * Raw YAML imports allow live reload without shipping the YAML parser to clients.
 * Every page uses these validated objects so information stays synchronized.
 */
import { z } from 'zod';
import { parse } from 'yaml';
import profileText from '../data/profile.yaml?raw';
import journeyText from '../data/journey.yaml?raw';
import { getCollection } from 'astro:content';
import { withBase } from './urls.mjs';
import { isPublished } from './publishing.mjs';
import {
  iconSchema,
  journeyTypeSchema,
  resourceLinkSchema,
  resourceUrlSchema,
  resumeOverrideSchema,
  authorSchema,
  authorName,
  customDetailSchema,
  type ResourceLink,
} from './schemas';

const localAsset = z
  .string()
  .refine((v) => !v || /^\/(?!\/)/.test(v), 'Use a local path starting with /');
const id = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, 'Use a stable lowercase ID with dashes');
const profileSchema = z.object({
  name: z.string().min(1),
  monogram: z.string().min(1),
  role: z.string(),
  intro: z.string(),
  description: z.string(),
  bio: z.array(z.string()),
  email: z.union([z.literal(''), z.email()]),
  location: z.string(),
  portrait: localAsset,
  resumePdf: localAsset,
  portraitAlt: z.string().default('Profile portrait'),
  portraitDemo: z.boolean().default(false),
  portraitPosition: z
    .string()
    .regex(/^\d{1,3}% \d{1,3}%$/, 'Use a crop position such as 50% 35%')
    .default('50% 50%'),
  socials: z
    .array(
      z.object({
        id,
        label: z.string(),
        icon: iconSchema.default('globe'),
        url: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]),
        showOnResume: z.boolean().default(false),
      }),
    )
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      'Social IDs must be unique',
    ),
  showSamples: z.boolean(),
  currentFocus: z.object({
    title: z.string(),
    description: z.string(),
    topics: z.array(z.string()),
    icon: iconSchema.default('compass'),
  }),
  skills: z
    .array(
      z.object({
        id,
        category: z.string(),
        items: z.array(z.string()),
        sample: z.boolean().default(false),
      }),
    )
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      'Skill IDs must be unique',
    ),
  interests: z.array(z.object({ label: z.string(), icon: iconSchema.default('compass') })),
  researchInterests: z.array(z.string()),
});
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a quoted YYYY-MM date');
const journeyEntrySchema = z
  .object({
    id,
    type: journeyTypeSchema,
    title: z.string(),
    organization: z.string(),
    start: month,
    end: month.optional(),
    description: z.string(),
    highlights: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    links: z.array(resourceLinkSchema).default([]),
    url: resourceUrlSchema.optional(),
    sample: z.boolean().default(false),
    icon: iconSchema.optional(),
    order: z.number().optional(),
    location: z.string().optional(),
    employmentType: z.string().optional(),
    coursework: z.array(z.string()).default([]),
    thesis: z.string().optional(),
    grade: z.string().optional(),
    authors: z.array(authorSchema).default([]),
    venue: z.string().optional(),
    status: z.string().optional(),
    // Expanded website content is opt-in and never copied into the résumé automatically.
    abstract: z.string().optional(),
    citation: z.string().optional(),
    credentialId: z.string().optional(),
    expires: month.optional(),
    details: z.array(customDetailSchema).default([]),
    resume: resumeOverrideSchema,
  })
  .refine((item) => !item.end || item.end >= item.start, 'End date must not precede start date');
const journeySchema = z.object({
  page: z.object({ title: z.string(), eyebrow: z.string(), description: z.string() }),
  sections: z
    .array(
      z.object({
        id,
        label: z.string(),
        eyebrow: z.string().default(''),
        icon: iconSchema,
        types: z.array(journeyTypeSchema).min(1),
        layout: z.enum(['timeline', 'cards']),
        enabled: z.boolean().default(true),
        description: z.string().default(''),
        links: z.array(resourceLinkSchema).default([]),
      }),
    )
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      'Section IDs must be unique',
    ),
  entries: z
    .array(journeyEntrySchema)
    .refine(
      (items) => new Set(items.map((item) => item.id)).size === items.length,
      'Journey IDs must be unique',
    ),
});
/** Attach the filename to validation errors so the right edit location is obvious. */
export function readData<T extends z.ZodType>(
  text: string,
  schema: T,
  filename: string,
): z.infer<T> {
  try {
    return schema.parse(parse(text));
  } catch (error) {
    throw new Error(`${filename}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
export const profile = readData(profileText, profileSchema, 'src/data/profile.yaml');
export const journeyConfig = readData(journeyText, journeySchema, 'src/data/journey.yaml');
export const journey = journeyConfig.entries
  .filter((item) => profile.showSamples || !item.sample)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || b.start.localeCompare(a.start));
export const skills = profile.skills.filter((item) => profile.showSamples || !item.sample);
export const socials = profile.socials.filter((item) => item.url || profile.showSamples);
export type JourneyEntry = z.infer<typeof journeyEntrySchema>;
/** Keep legacy single URL fields working; new content should use links[]. */
export function resourceLinks(item: {
  links?: ResourceLink[];
  url?: string;
  demo?: string;
  repository?: string;
}): ResourceLink[] {
  const links = [...(item.links || [])];
  for (const [label, target, icon] of [
    ['Details', item.url, 'link'],
    ['Live project', item.demo, 'globe'],
    ['Source code', item.repository, 'github'],
  ]) {
    if (target && !links.some((link) => link.url === target))
      links.push({ label: label!, url: target, icon: icon! });
  }
  return links;
}
/** Optional academic/career metadata; empty values never create empty labels. */
export function journeyDetails(item: JourneyEntry) {
  return [
    item.location && `Location: ${item.location}`,
    item.employmentType,
    item.coursework.length && `Coursework: ${item.coursework.join(', ')}`,
    item.thesis && `Thesis: ${item.thesis}`,
    item.grade && `Grade: ${item.grade}`,
    item.authors.length && `Authors: ${item.authors.map(authorName).join(', ')}`,
    item.venue && `Venue: ${item.venue}`,
    item.status,
  ].filter(Boolean) as string[];
}
export const url = (path: string) => withBase(path, import.meta.env.BASE_URL);
export const formatDate = (date: Date) =>
  new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
export const formatMonth = (value: string) =>
  new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(value + '-01T00:00:00Z'),
  );
export const journeyDate = (item: JourneyEntry) =>
  `${formatMonth(item.start)}${['experience', 'education', 'volunteering', 'research'].includes(item.type) ? ` — ${item.end ? formatMonth(item.end) : 'Present'}` : ''}`;
export const readingTime = (body = '') =>
  Math.max(1, Math.ceil(body.trim().split(/\s+/).length / 200));
/** Lists, detail routes, feeds, and résumé sources share these publication rules. */
export async function posts() {
  return (await getCollection('blog'))
    .filter((p) => isPublished(p.data, { showSamples: profile.showSamples }))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
export async function projects() {
  return (await getCollection('projects'))
    .filter((p) => isPublished(p.data, { showSamples: profile.showSamples }))
    .sort((a, b) => a.data.order - b.data.order);
}
