/** Build one résumé view model from existing portfolio data.
 * Edit resume.json for order/defaults, or each source entry's `resume` block
 * for shorter wording. No career/project information is copied into templates.
 */
import deployment from '../../site.config.mjs';
import { z } from 'zod';
import resumeData from '../data/resume.json';
import {
  readData,
  profile,
  journey,
  skills,
  posts,
  projects,
  journeyDate,
  journeyDetails,
  resourceLinks,
  formatDate,
  url,
} from './data';
import { iconSchema, resourceLinkSchema, type ResourceLink } from './schemas';

const customEntry = z.object({
  id: z.string().min(1),
  title: z.string(),
  subtitle: z.string().default(''),
  date: z.string().default(''),
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  links: z.array(resourceLinkSchema).default([]),
  selected: z.boolean().default(true),
  sample: z.boolean().default(false),
});
const schema = z.object({
  headline: z.string().default(''),
  summary: z.string().default(''),
  print: z.object({
    email: z.boolean(),
    location: z.boolean(),
    socials: z.boolean(),
    phone: z.boolean().default(true),
    portfolio: z.boolean().default(true),
    descriptions: z.boolean(),
    details: z.boolean(),
    links: z.boolean(),
  }),
  sections: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9_-]+$/),
        label: z.string(),
        icon: iconSchema,
        source: z.enum([
          'summary',
          'skills',
          'experience',
          'education',
          'volunteering',
          'certification',
          'award',
          'research',
          'projects',
          'writing',
          'custom',
        ]),
        enabled: z.boolean().default(true),
        selected: z.boolean().default(true),
        entryIds: z.array(z.string()).default([]),
        entries: z.array(customEntry).default([]),
      }),
    )
    .refine(
      (sections) => new Set(sections.map((section) => section.id)).size === sections.length,
      'Résumé section IDs must be unique',
    ),
});
export const resumeConfig = readData(resumeData, schema, 'src/data/resume.json');
// Share the same public contacts, choice IDs and defaults with the print controls.
// Show readable URLs so a paper copy still contains usable professional links.
const print = resumeConfig.print;
const portfolio = deployment.origin ? new URL(url('/'), deployment.origin).href : '';
function displayUrl(href: string) {
  return href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}
export const resumeContacts = [
  {
    id: 'email',
    label: 'Email',
    text: profile.email,
    href: `mailto:${profile.email}`,
    selected: print.email,
  },
  {
    id: 'phone',
    label: 'Phone',
    text: profile.phone,
    href: `tel:${profile.phone.replace(/[^+0-9]/g, '')}`,
    selected: print.phone,
  },
  { id: 'location', label: 'Location', text: profile.location, href: '', selected: print.location },
  ...profile.socials
    .filter((item) => item.url && item.showOnResume)
    .map((item) => ({
      id: item.id,
      label: item.label,
      text: displayUrl(item.url),
      href: item.url,
      selected: print.socials,
    })),
  {
    id: 'portfolio',
    label: 'Portfolio',
    text: displayUrl(portfolio),
    href: portfolio,
    selected: print.portfolio,
  },
].filter((contact) => contact.text);

export interface ResumeEntry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  summary: string;
  highlights: string[];
  details: string[];
  links: ResourceLink[];
  selected: boolean;
  sample: boolean;
  compact?: boolean;
}
export interface ResumeSection {
  id: string;
  label: string;
  icon: string;
  selected: boolean;
  entries: ResumeEntry[];
}
const blank = {
  subtitle: '',
  date: '',
  summary: '',
  highlights: [],
  details: [],
  links: [],
  selected: true,
  sample: false,
};

/** Text hashes keep a bullet's saved selection stable when nearby bullets move. */
export function detailKey(text: string) {
  let hash = 2166136261;
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}
export async function resumeSections(): Promise<ResumeSection[]> {
  const projectEntries = await projects();
  const articles = await posts();
  const result: ResumeSection[] = [];
  for (const section of resumeConfig.sections.filter((section) => section.enabled)) {
    let entries: ResumeEntry[];
    switch (section.source) {
      case 'summary':
        entries = [
          {
            ...blank,
            id: 'summary',
            title: '',
            summary: resumeConfig.summary || profile.description,
          },
        ];
        break;
      case 'skills':
        entries = skills
          .filter((skill) => skill.items.some((item) => item.trim()))
          .map((skill) => ({
            ...blank,
            id: skill.id,
            title: skill.category,
            summary: skill.items.join(', '),
            compact: true,
            sample: skill.sample,
          }));
        break;
      case 'projects':
        entries = projectEntries
          .filter((p) => p.data.resume.enabled)
          .map((p) => ({
            ...blank,
            id: p.id,
            title: p.data.title,
            date: p.data.year,
            subtitle: p.data.role,
            summary: p.data.resume.summary ?? p.data.description,
            highlights: p.data.resume.highlights ?? [],
            details:
              p.data.resume.details ??
              (p.data.tags.length ? [`Technologies: ${p.data.tags.join(', ')}`] : []),
            links: resourceLinks(p.data),
            selected: p.data.resume.selected,
            sample: p.data.sample,
          }));
        break;
      case 'writing':
        entries = articles
          .filter((p) => p.data.resume.enabled)
          .map((p) => ({
            ...blank,
            id: p.id,
            title: p.data.title,
            date: formatDate(p.data.date),
            summary: p.data.resume.summary ?? p.data.description,
            highlights: p.data.resume.highlights ?? [],
            selected: p.data.resume.selected,
            sample: p.data.sample,
            links: [
              { label: 'Read article', url: url(`/blog/${p.id}/`), icon: 'pen' },
              ...p.data.links,
            ],
          }));
        break;
      case 'custom':
        entries = section.entries
          .filter((entry) => profile.showSamples || !entry.sample)
          .map((entry) => ({ ...blank, ...entry }));
        break;
      default:
        entries = journey
          .filter(
            (entry) =>
              entry.resume.enabled &&
              (section.source === 'research'
                ? ['research', 'publication'].includes(entry.type)
                : entry.type === section.source),
          )
          .map((entry) => ({
            id: entry.id,
            title: entry.title,
            // Role metadata belongs with the employer even when optional details are off.
            subtitle:
              entry.type === 'experience'
                ? [entry.organization, entry.employmentType, entry.location]
                    .filter(Boolean)
                    .join(' · ')
                : entry.organization,
            date: journeyDate(entry),
            summary: entry.resume.summary ?? entry.description,
            highlights: entry.resume.highlights ?? entry.highlights,
            details:
              entry.resume.details ??
              journeyDetails({
                ...entry,
                grade: undefined,
                ...(entry.type === 'experience' && {
                  location: undefined,
                  employmentType: undefined,
                }),
              }),
            links: resourceLinks(entry),
            selected: entry.resume.selected,
            sample: entry.sample,
          }));
    }
    // Empty summaries and custom rows should never leave an orphan heading.
    entries = entries.filter(
      (entry) =>
        entry.title.trim() || entry.summary.trim() || entry.highlights.length || entry.links.length,
    );
    // Explicit IDs curate and order a résumé independently of the full website.
    if (section.entryIds.length) {
      const available = new Map(entries.map((entry) => [entry.id, entry]));
      entries = section.entryIds.flatMap((id) => (available.has(id) ? [available.get(id)!] : []));
    }
    if (new Set(entries.map((entry) => entry.id)).size !== entries.length)
      throw new Error(`resume.json: duplicate entry ID in ${section.id}`);
    if (entries.length)
      result.push({
        id: section.id,
        label: section.label,
        icon: section.icon,
        selected: section.selected,
        entries,
      });
  }
  return result;
}
