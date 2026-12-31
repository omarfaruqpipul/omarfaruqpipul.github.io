/** Shared content contracts. Add optional fields here before rendering them.
 * Icon names are validated so misspellings in JSON or Markdown produce useful build errors.
 */
import { z } from 'zod';
import { hasIcon } from './icons';
export const iconSchema = z.string().refine(hasIcon, 'Unknown icon; see src/lib/icons.ts');
export const resourceUrlSchema = z.string().refine((value) => {
  if (/^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, 'Use a complete http(s) URL or a /path to a local file');
export const resourceLinkSchema = z.object({
  label: z.string().min(1),
  url: resourceUrlSchema,
  icon: iconSchema.default('link'),
  // Optional emphasis; existing links retain their understated appearance.
  primary: z.boolean().optional(),
});
/** Shared website-only metadata. Keep long details out of the résumé by default. */
export const customDetailSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  url: resourceUrlSchema.optional(),
});
// Authors can be plain names or objects with a profile link.
export const authorSchema = z.union([
  z.string().min(1),
  z.object({ name: z.string().min(1), url: resourceUrlSchema.optional() }),
]);
export const authorName = (author: z.infer<typeof authorSchema>) =>
  typeof author === 'string' ? author : author.name;
export const resumeOverrideSchema = z
  .object({
    enabled: z.boolean().default(true),
    selected: z.boolean().default(true),
    summary: z.string().optional(),
    highlights: z.array(z.string()).optional(),
    // Use [] to omit long website metadata (e.g. coursework) from the résumé.
    details: z.array(z.string()).optional(),
  })
  .default({ enabled: true, selected: true });
export type ResourceLink = z.infer<typeof resourceLinkSchema>;
export const journeyTypeSchema = z.enum([
  'experience',
  'education',
  'volunteering',
  'research',
  'publication',
  'certification',
  'award',
]);
export const typePresentation = {
  experience: { label: 'Experience', icon: 'briefcase' },
  education: { label: 'Education', icon: 'graduation' },
  volunteering: { label: 'Volunteering', icon: 'community' },
  research: { label: 'Research', icon: 'research' },
  publication: { label: 'Publication', icon: 'publication' },
  certification: { label: 'Certification', icon: 'certificate' },
  award: { label: 'Award', icon: 'award' },
};
