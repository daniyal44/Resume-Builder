import { describe, expect, it } from 'vitest';
import { parsePdfResumeText } from '../src/services/pdfParser';

const textBasedResume = [
  'JANE DOE',
  'jane.doe@example.com | +1 (555) 123-4567 | https://janedoe.dev',
  'SUMMARY',
  'Product designer with eight years of experience shipping accessible interfaces.',
  'EXPERIENCE',
  'Acme Corp',
  'Senior Product Designer',
  '• Led a redesign that lifted activation by 18%',
  '• Built the design system used by four squads',
  'EDUCATION',
  'State University',
  'BSc Computer Science',
  'SKILLS',
  'Figma, Prototyping, Design Systems',
  'LANGUAGES',
  'English (Native), Spanish (Fluent)',
].join('\n');

describe('parsePdfResumeText', () => {
  it('extracts contact details from the header block', () => {
    const result = parsePdfResumeText(textBasedResume);
    expect(result.header.fullName).toBe('JANE DOE');
    expect(result.header.email).toBe('jane.doe@example.com');
    expect(result.header.contactNumber).toBe('+15551234567');
    expect(result.header.website).toBe('https://janedoe.dev');
  });

  it('maps section headings into the matching resume sections', () => {
    const result = parsePdfResumeText(textBasedResume);
    expect(result.summary).toContain('Product designer with eight years');
    expect(result.experience.length).toBeGreaterThan(0);
    expect(result.experience[0].company).toContain('Acme');
    expect(result.education.length).toBeGreaterThan(0);
    expect(result.skills).toContain('Figma');
    expect(result.skills).toContain('Design Systems');
    expect(result.languages).toContain('English');
  });

  it('splits comma-separated skills and removes duplicates', () => {
    const result = parsePdfResumeText(['SKILLS', 'React, React, TypeScript, Node.js'].join('\n'));
    expect(result.skills.filter((skill) => skill === 'React')).toHaveLength(1);
    expect(result.skills).toContain('TypeScript');
  });

  it('falls back safely for an empty document instead of throwing', () => {
    const result = parsePdfResumeText('');
    expect(result.header.fullName).toBe('Imported Resume');
    expect(result.experience).toEqual([]);
    expect(result.templateId).toBe('modern-sidebar');
  });

  it('keeps layout-safe defaults for sections the PDF does not contain', () => {
    const result = parsePdfResumeText('JOHN SMITH\njohn@example.com');
    expect(result.projects).toEqual([]);
    expect(result.interests).toEqual([]);
    expect(result.certifications).toBe('');
  });
});
