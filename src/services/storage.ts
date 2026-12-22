import type { ResumeData } from '../types/resume';

export interface SavedResume {
  id: string;
  name: string;
  updatedAt: string; // ISO date string
  data: ResumeData;
}

export const RESUMES_KEY = 'resume_builder_resumes';
export const THEME_KEY = 'theme';

export type ThemeName = 'light' | 'dark';

/**
 * localStorage can be missing (SSR, tests), disabled (privacy modes) or full.
 * Every access goes through here so a storage failure never throws into React's
 * render or event handlers — the app stays usable and the caller can warn.
 */
function getStorage(): Storage | null {
  try {
    const storage = globalThis.localStorage;
    if (!storage) return null;
    const probe = '__ownresume_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/** True when resume data can actually be persisted in this browser. */
export const isStorageAvailable = (): boolean => getStorage() !== null;

const isSavedResume = (value: unknown): value is SavedResume => {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<SavedResume>;
  return (
    typeof entry.id === 'string' &&
    entry.id.length > 0 &&
    typeof entry.updatedAt === 'string' &&
    !!entry.data &&
    typeof entry.data === 'object'
  );
};

export function loadResumes(): SavedResume[] {
  const storage = getStorage();
  if (!storage) return [];

  try {
    const raw = storage.getItem(RESUMES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Drop entries written by an older or corrupted version instead of letting
    // them crash the dashboard or the preview.
    return parsed.filter(isSavedResume);
  } catch {
    return [];
  }
}

/** Writes the list; returns false when the browser refused the save (quota/blocked). */
function writeAll(resumes: SavedResume[]): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(RESUMES_KEY, JSON.stringify(resumes));
    return true;
  } catch {
    return false;
  }
}

export function saveResume(resume: SavedResume): boolean {
  const all = loadResumes();
  const index = all.findIndex((entry) => entry.id === resume.id);
  if (index >= 0) {
    all[index] = resume;
  } else {
    all.unshift(resume);
  }
  return writeAll(all);
}

export function deleteResume(id: string): void {
  writeAll(loadResumes().filter((entry) => entry.id !== id));
}

export function loadTheme(): ThemeName | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const value = storage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme: ThemeName): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // A theme preference is not worth surfacing an error for.
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}
