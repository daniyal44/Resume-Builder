import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ACCENT,
  DEFAULT_TEMPLATE,
  TEMPLATE_IDS,
  createBlankResume,
  normalizeResumeData,
  parseResumeJson,
  resumeFileName,
} from '../src/services/resumeIO';

const sample = {
  header: {
    fullName: 'Jane Doe',
    headline: 'Product Designer',
    email: 'jane@example.com',
    website: 'https://jane.dev',
    contactNumber: '+1 555 123 4567',
    physicalAddress: '1 Main St, Springfield',
    profilePicture: 'data:image/png;base64,AAAA',
  },
  profiles: [{ id: 'p1', network: 'LinkedIn', username: 'jane', url: 'https://linkedin.com/in/jane' }],
  experience: [
    { id: 'e1', company: 'Acme', role: 'Designer', startDate: '2020', endDate: 'Present', description: 'Did things' },
  ],
  education: [{ id: 'ed1', degree: 'BSc CS', school: 'State University', year: '2019', gpa: '3.9' }],
  projects: [{ id: 'pr1', name: 'Portfolio', description: 'A site', url: 'https://jane.dev', startDate: '', endDate: '' }],
  skills: ['Figma', 'Figma', 'Prototyping'],
  interests: ['Cycling'],
  summary: 'Designer with 8 years of experience.',
  certifications: 'None',
  languages: 'English (Native)',
  templateId: 'classic',
  accentColor: '#10b981',
};

describe('createBlankResume', () => {
  it('returns a complete, empty resume with defaults', () => {
    const blank = createBlankResume();
    expect(blank.header.fullName).toBe('');
    expect(blank.templateId).toBe(DEFAULT_TEMPLATE);
    expect(blank.accentColor).toBe(DEFAULT_ACCENT);
    expect(blank.experience).toEqual([]);
    expect(blank.skills).toEqual([]);
  });

  it('returns a fresh object each time (no shared mutable arrays)', () => {
    const first = createBlankResume();
    const second = createBlankResume();
    first.skills.push('TypeScript');
    expect(second.skills).toEqual([]);
    expect(first).not.toBe(second);
  });
});

describe('normalizeResumeData', () => {
  it('round-trips a full resume', () => {
    const result = normalizeResumeData(sample);
    expect(result.header.fullName).toBe('Jane Doe');
    expect(result.experience).toHaveLength(1);
    expect(result.experience[0].company).toBe('Acme');
    expect(result.education[0].school).toBe('State University');
    expect(result.templateId).toBe('classic');
    expect(result.accentColor).toBe('#10b981');
  });

  it('accepts an export wrapper such as { data: resume }', () => {
    expect(normalizeResumeData({ id: 'x', name: 'Jane', updatedAt: '2026-01-01', data: sample }).header.fullName)
      .toBe('Jane Doe');
  });

  it('accepts a legacy { resumeData: resume } wrapper', () => {
    expect(normalizeResumeData({ resumeData: sample }).header.email).toBe('jane@example.com');
  });

  it('throws for input that is not a resume', () => {
    expect(() => normalizeResumeData(null)).toThrow(/resume object/i);
    expect(() => normalizeResumeData('nope')).toThrow(/resume object/i);
    expect(() => normalizeResumeData({ unrelated: true })).toThrow(/resume fields/i);
  });

  it('drops non-string fields instead of letting them reach the templates', () => {
    const result = normalizeResumeData({
      header: { fullName: 12345, email: { evil: true }, headline: ['a'] },
      summary: 42,
      skills: 'not-an-array',
      experience: [{ company: 'Acme', role: null, description: 7 }],
    });
    expect(result.header.fullName).toBe('12345');
    expect(result.header.email).toBe('');
    expect(result.header.headline).toBe('');
    expect(result.summary).toBe('42');
    expect(result.skills).toEqual([]);
    expect(result.experience[0].role).toBe('');
    expect(result.experience[0].description).toBe('7');
  });

  it('normalises unknown templates and invalid accent colours', () => {
    const result = normalizeResumeData({ ...sample, templateId: 'not-a-template', accentColor: 'red' });
    expect(result.templateId).toBe(DEFAULT_TEMPLATE);
    expect(result.accentColor).toBe(DEFAULT_ACCENT);
    expect(TEMPLATE_IDS).toContain(result.templateId);
  });

  it('deduplicates skills and interests but keeps their order', () => {
    const result = normalizeResumeData({ skills: ['B', 'A', 'B', '  A  ', ''], interests: ['a', 'a'] });
    expect(result.skills).toEqual(['B', 'A']);
    expect(result.interests).toEqual(['a']);
  });

  it('generates ids for entries that have none and keeps stable ones', () => {
    let counter = 0;
    const makeId = () => `generated-${++counter}`;
    const result = normalizeResumeData(
      { experience: [{ company: 'A' }, { id: 'stable', company: 'B' }] },
      makeId,
    );
    expect(result.experience[0].id).toBe('generated-1');
    expect(result.experience[1].id).toBe('stable');
  });

  it('rejects unsafe profile-picture sources but keeps data URLs and http(s)', () => {
    expect(normalizeResumeData({ header: { profilePicture: 'javascript:alert(1)' } }).header.profilePicture).toBe('');
    expect(normalizeResumeData({ header: { profilePicture: 'data:image/png;base64,AA' } }).header.profilePicture)
      .toBe('data:image/png;base64,AA');
    expect(normalizeResumeData({ header: { profilePicture: 'https://x.dev/a.png' } }).header.profilePicture)
      .toBe('https://x.dev/a.png');
  });

  it('caps runaway arrays from hand-edited files', () => {
    const many = Array.from({ length: 5000 }, (_, i) => ({ company: `C${i}` }));
    expect(normalizeResumeData({ experience: many }).experience.length).toBeLessThanOrEqual(200);
  });
});

describe('parseResumeJson', () => {
  it('parses a valid backup', () => {
    expect(parseResumeJson(JSON.stringify(sample)).header.fullName).toBe('Jane Doe');
  });

  it('reports invalid JSON clearly', () => {
    expect(() => parseResumeJson('{ not json')).toThrow(/not valid JSON/i);
  });
});

describe('resumeFileName', () => {
  it('builds a safe file name from the name on the resume', () => {
    expect(resumeFileName(createBlankResume(), 'json')).toBe('resume_resume.json');
    expect(resumeFileName({ ...createBlankResume(), header: { ...createBlankResume().header, fullName: 'Jane / Doe: CV' } }, 'json'))
      .toBe('Jane_Doe_CV_resume.json');
  });
});
