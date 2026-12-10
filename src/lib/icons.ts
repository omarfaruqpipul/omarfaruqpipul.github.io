/** Central icon catalog: use these names in YAML/Markdown icon fields.
 * Add a 24×24 SVG path to customize a section icon. Brands are build-time imports;
 * only rendered SVG paths reach the browser, not the entire icon library.
 */
import { siGithub, siLeetcode, siCodeforces, siKaggle, siGooglescholar } from 'simple-icons';
export const outlineIcons: Record<string, string> = {
  sun: 'M12 3v1m0 16v1M3 12h1m16 0h1M5.6 5.6l.7.7m11.4 11.4.7.7M5.6 18.4l.7-.7M17.7 6.3l.7-.7M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  moon: 'M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'm6 6 12 12M6 18 18 6',
  search: 'M21 21l-4.3-4.3M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm-1 2 9 6 9-6',
  copy: 'M9 9h12v12H9zM15 9V3H3v12h6',
  check: 'm5 12 4 4L19 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  code: 'm8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18',
  spark: 'm12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z',
  graduation: 'm2 8 10-5 10 5-10 5L2 8Zm4 2v7c4 3 8 3 12 0v-7M22 8v9',
  briefcase: 'M8 6V3h8v3M3 7h18v14H3V7Zm0 5c6 4 12 4 18 0M10 12h4v4h-4z',
  research: 'M9 3h6m-5 0v6L4 19c-.5 1 .2 2 1 2h14c.8 0 1.5-1 1-2L14 9V3M7 14h10m-7 3h.01m4 1h.01',
  publication: 'M5 3h10l4 4v14H5V3Zm10 0v5h4M8 12h8M8 16h8',
  file: 'M5 3h10l4 4v14H5V3Zm10 0v5h4M8 12h5M8 16h8',
  project: 'M3 4h7l2 3h9v13H3V4Zm5 8-2 2 2 2m8-4 2 2-2 2m-3-5-2 6',
  pen: 'm15 4 5 5M4 20l4-1L21 6l-4-4L4 15v5ZM13 20h8',
  book: 'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15',
  award: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM8 11 6 22l6-3 6 3-2-11',
  certificate: 'M13 20H3V4h18v8M6 8h12M6 12h5M18 11l2 2 3 1-1 3v3l-4-1-4 1v-3l-1-3 3-1 2-2Z',
  community:
    'M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 21v-3a7 7 0 0 1 14 0v3M18 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 5M6 4a3 3 0 0 0 0 6m-2 4a5 5 0 0 0-3 5',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',
  design: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14 22 21h-9l4.5-7Z',
  compass: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16 8l-3 5-5 3 3-5 5-3Z',
  link: 'm10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0',
  print: 'M6 8V2h12v6M6 17H2V8h20v9h-4M6 14h12v8H6v-8Zm12-3h.01',
  location: 'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0ZM15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
};
// Simple Icons is CC0. LinkedIn is a custom geometric wordmark.
export const brandIcons: Record<string, string> = {
  github: siGithub.path,
  leetcode: siLeetcode.path,
  codeforces: siCodeforces.path,
  kaggle: siKaggle.path,
  'google-scholar': siGooglescholar.path,
  linkedin:
    'M4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM2 9h4v13H2V9Zm7 0h4v2c1-2 3-2 4-2 4 0 5 2 5 6v7h-4v-7c0-2-1-3-2-3-2 0-3 1-3 3v7H9V9Z',
};
export const hasIcon = (name: string) => name in outlineIcons || name in brandIcons;
