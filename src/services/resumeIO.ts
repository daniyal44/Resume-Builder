import type {
  EducationData,
  ExperienceData,
  HeaderData,
  ProfileData,
  ProjectData,
  ResumeData,
} from '../types/resume';

/**
 * Resume model boundary: defaults, validation and (de)serialisation.
 *
 * Everything that enters the app from outside — a JSON backup, an imported PDF,
 * or a previously stored resume — passes through `normalizeResumeData` first.
 * The templates render whatever they are given, so unvalidated input could
 * crash the preview (for example an object where a string is expected).
 */

export const TEMPLATE_IDS = [
  'classic',
  'modern-sidebar',
  'bold-header',
  'pikachu',
  'minimal',
  'creative-grid',
  'professional-split',
  'elegant-minimal',
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const DEFAULT_TEMPLATE: TemplateId = 'modern-sidebar';
export const DEFAULT_ACCENT = '#3b82f6';

/** Upper bounds keep a hand-edited backup file from freezing the UI. */
const MAX_ENTRIES = 200;
const MAX_SKILLS = 200;
const MAX_TEXT = 20_000;

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

const asString = (value: unknown, fallback = ''): string => {
  if (typeof value === 'string') return value.slice(0, MAX_TEXT);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
};

const asId = (value: unknown, makeId: () => string): string => {
  const id = asString(value).trim();
  return id.length > 0 && id.length <= 100 ? id : makeId();
};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value.slice(0, MAX_ENTRIES) : []);

const asTemplateId = (value: unknown): TemplateId =>
  typeof value === 'string' && (TEMPLATE_IDS as readonly string[]).includes(value)
    ? (value as TemplateId)
    : DEFAULT_TEMPLATE;

const asAccentColor = (value: unknown): string =>
  typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim() : DEFAULT_ACCENT;

const dedupeStrings = (value: unknown): string[] => {
  const seen = new Set<string>();
  for (const entry of asArray(value)) {
    const text = asString(entry).trim();
    if (text) seen.add(text.slice(0, 200));
    if (seen.size >= MAX_SKILLS) break;
  }
  return [...seen];
};

export const createBlankResume = (): ResumeData => ({
  header: {
    profilePicture: '',
    fullName: '',
    headline: '',
    email: '',
    website: '',
    contactNumber: '',
    physicalAddress: '',
  },
  profiles: [],
  education: [],
  experience: [],
  projects: [],
  skills: [],
  interests: [],
  summary: '',
  certifications: '',
  languages: '',
  templateId: DEFAULT_TEMPLATE,
  accentColor: DEFAULT_ACCENT,
});

const normalizeHeader = (value: unknown): HeaderData => {
  const source = asRecord(value) ?? {};
  const blank = createBlankResume().header;
  return {
    // Profile pictures are data URLs (uploaded files) or plain http(s) URLs.
    // Anything else is dropped so an imported file cannot inject another scheme.
    profilePicture: sanitizeImageSource(source.profilePicture),
    fullName: asString(source.fullName, blank.fullName),
    headline: asString(source.headline, blank.headline),
    email: asString(source.email, blank.email),
    website: asString(source.website, blank.website),
    contactNumber: asString(source.contactNumber, blank.contactNumber),
    physicalAddress: asString(source.physicalAddress, blank.physicalAddress),
  };
};

const sanitizeImageSource = (value: unknown): string => {
  const raw = asString(value).trim();
  if (!raw) return '';
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(raw)) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  return '';
};

const normalizeProfiles = (value: unknown, makeId: () => string): ProfileData[] =>
  asArray(value).map((entry) => {
    const source = asRecord(entry) ?? {};
    return {
      id: asId(source.id, makeId),
      network: asString(source.network),
      username: asString(source.username),
      url: asString(source.url),
    };
  });

const normalizeExperience = (value: unknown, makeId: () => string): ExperienceData[] =>
  asArray(value).map((entry) => {
    const source = asRecord(entry) ?? {};
    return {
      id: asId(source.id, makeId),
      company: asString(source.company),
      role: asString(source.role),
      startDate: asString(source.startDate),
      endDate: asString(source.endDate),
      description: asString(source.description),
    };
  });

const normalizeEducation = (value: unknown, makeId: () => string): EducationData[] =>
  asArray(value).map((entry) => {
    const source = asRecord(entry) ?? {};
    return {
      id: asId(source.id, makeId),
      degree: asString(source.degree),
      school: asString(source.school),
      year: asString(source.year),
      gpa: asString(source.gpa),
    };
  });

const normalizeProjects = (value: unknown, makeId: () => string): ProjectData[] =>
  asArray(value).map((entry) => {
    const source = asRecord(entry) ?? {};
    return {
      id: asId(source.id, makeId),
      name: asString(source.name),
      description: asString(source.description),
      url: asString(source.url),
      startDate: asString(source.startDate),
      endDate: asString(source.endDate),
    };
  });

/**
 * Accepts a raw resume object (or an export wrapper such as `{ data: {...} }`)
 * and returns a complete, type-safe `ResumeData`. Throws when the input is not
 * a resume-shaped object at all.
 */
export function normalizeResumeData(input: unknown, makeId: () => string = defaultId): ResumeData {
  const root = asRecord(input);
  if (!root) throw new Error('This file does not contain a resume object.');

  const wrapped = asRecord(root.data) ?? asRecord(root.resumeData);
  const source = wrapped ?? root;

  const looksLikeResume =
    asRecord(source.header) !== null ||
    Array.isArray(source.experience) ||
    Array.isArray(source.education) ||
    Array.isArray(source.skills) ||
    typeof source.summary === 'string';

  if (!looksLikeResume) throw new Error('This file does not contain resume fields.');

  const blank = createBlankResume();

  return {
    header: normalizeHeader(source.header),
    profiles: normalizeProfiles(source.profiles, makeId),
    education: normalizeEducation(source.education, makeId),
    experience: normalizeExperience(source.experience, makeId),
    projects: normalizeProjects(source.projects, makeId),
    skills: dedupeStrings(source.skills),
    interests: dedupeStrings(source.interests),
    summary: asString(source.summary, blank.summary),
    certifications: asString(source.certifications, blank.certifications),
    languages: asString(source.languages, blank.languages),
    templateId: asTemplateId(source.templateId),
    accentColor: asAccentColor(source.accentColor),
  };
}

/** Parses JSON text from a backup file. Throws a readable error on bad input. */
export function parseResumeJson(text: string, makeId?: () => string): ResumeData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON.');
  }
  return normalizeResumeData(parsed, makeId);
}

export const resumeFileName = (data: ResumeData, extension: 'json'): string => {
  const base = (data.header.fullName || 'resume').trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
  return `${base || 'resume'}_resume.${extension}`;
};

/** Triggers a browser download without a network round trip or blob URL leak. */
export function downloadJson(data: ResumeData): void {
  const uri = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;
  const anchor = document.createElement('a');
  anchor.href = uri;
  anchor.download = resumeFileName(data, 'json');
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

let idCounter = 0;

function defaultId(): string {
  idCounter += 1;
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
  return random;
}

export const newId = defaultId;
