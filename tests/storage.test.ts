import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RESUMES_KEY,
  THEME_KEY,
  deleteResume,
  isStorageAvailable,
  loadResumes,
  loadTheme,
  saveResume,
  saveTheme,
} from '../src/services/storage';
import { createBlankResume } from '../src/services/resumeIO';
import type { SavedResume } from '../src/services/storage';

function createMockStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => (map.has(key) ? (map.get(key) as string) : null),
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => void map.delete(key),
    setItem: (key: string, value: string) => void map.set(key, value),
  } as Storage;
}

const entry = (id: string, name: string): SavedResume => ({
  id,
  name,
  updatedAt: '2026-01-01T00:00:00.000Z',
  data: { ...createBlankResume(), header: { ...createBlankResume().header, fullName: name } },
});

describe('storage', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMockStorage();
    vi.stubGlobal('localStorage', storage);
  });

  it('reports availability when localStorage works', () => {
    expect(isStorageAvailable()).toBe(true);
  });

  it('starts empty and saves a resume', () => {
    expect(loadResumes()).toEqual([]);
    expect(saveResume(entry('a', 'Jane'))).toBe(true);
    expect(loadResumes()).toHaveLength(1);
    expect(loadResumes()[0].name).toBe('Jane');
  });

  it('updates an existing resume in place instead of duplicating it', () => {
    saveResume(entry('a', 'Jane'));
    saveResume(entry('b', 'Sam'));
    saveResume(entry('a', 'Jane Doe'));
    const all = loadResumes();
    expect(all).toHaveLength(2);
    expect(all.find((item) => item.id === 'a')?.name).toBe('Jane Doe');
  });

  it('deletes a resume by id', () => {
    saveResume(entry('a', 'Jane'));
    saveResume(entry('b', 'Sam'));
    deleteResume('a');
    expect(loadResumes().map((item) => item.id)).toEqual(['b']);
  });

  it('ignores corrupted JSON instead of throwing', () => {
    storage.setItem(RESUMES_KEY, '{oops');
    expect(loadResumes()).toEqual([]);
  });

  it('ignores a payload that is not an array', () => {
    storage.setItem(RESUMES_KEY, '{"id":"a"}');
    expect(loadResumes()).toEqual([]);
  });

  it('filters out malformed entries', () => {
    storage.setItem(
      RESUMES_KEY,
      JSON.stringify([{ id: 'good', updatedAt: '2026-01-01', data: {} }, { id: 42 }, null, 'text']),
    );
    const all = loadResumes();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe('good');
  });

  it('returns false when the browser refuses the write (quota or blocked)', () => {
    vi.stubGlobal('localStorage', {
      ...createMockStorage(),
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    });
    expect(saveResume(entry('a', 'Jane'))).toBe(false);
    expect(loadResumes()).toEqual([]);
  });

  it('persists the theme preference and ignores unknown values', () => {
    expect(loadTheme()).toBeNull();
    saveTheme('dark');
    expect(loadTheme()).toBe('dark');
    expect(storage.getItem(THEME_KEY)).toBe('dark');
    storage.setItem(THEME_KEY, 'purple');
    expect(loadTheme()).toBeNull();
  });
});
