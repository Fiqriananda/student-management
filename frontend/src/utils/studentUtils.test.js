import { describe, expect, it } from 'vitest';
import {
  calculateStudentStats,
  filterStudents,
  validateStudentForm,
} from './studentUtils.js';

describe('validateStudentForm', () => {
  it('returns valid for complete and valid student input', () => {
    const input = {
      nim: '2301001',
      name: 'Budi Santoso',
      major: 'Teknik Informatika',
      semester: 4,
      gpa: 3.75,
    };

    const result = validateStudentForm(input);

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('rejects empty required fields', () => {
    const input = {
      nim: '   ',
      name: '',
      major: '',
      semester: 4,
      gpa: 3.5,
    };

    const result = validateStudentForm(input);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('NIM wajib diisi');
    expect(result.errors).toContain('Nama wajib diisi');
    expect(result.errors).toContain('Jurusan wajib diisi');
  });

  it('rejects out-of-range semester and gpa', () => {
    const input = {
      nim: '2301002',
      name: 'Siti',
      major: 'Sistem Informasi',
      semester: 15,
      gpa: 4.5,
    };

    const result = validateStudentForm(input);

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });

  it('rejects null or non-object input safely', () => {
    const input = null;

    const result = validateStudentForm(input);

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(['Data mahasiswa tidak valid']);
  });
});

describe('filterStudents', () => {
  const sampleStudents = [
    { id: 1, nim: '2301001', name: 'Budi Santoso', major: 'Teknik Informatika' },
    { id: 2, nim: '2301002', name: 'Siti Rahmawati', major: 'Sistem Informasi' },
    { id: 3, nim: '2301003', name: 'Andi Pratama', major: 'Teknik Informatika' },
  ];

  it('filters by major case-insensitively', () => {
    const filters = { major: 'teknik informatika' };

    const result = filterStudents(sampleStudents, filters);

    expect(result).toHaveLength(2);
    expect(result.map((s) => s.nim)).toEqual(['2301001', '2301003']);
  });

  it('filters by search query matching nim or name', () => {
    const filters = { search: 'siti' };

    const result = filterStudents(sampleStudents, filters);

    expect(result).toHaveLength(1);
    expect(result[0].nim).toBe('2301002');
  });

  it('returns all students when filters are empty', () => {
    const filters = { major: '', search: '   ' };

    const result = filterStudents(sampleStudents, filters);

    expect(result).toHaveLength(3);
  });

  it('returns empty array for invalid non-array input', () => {
    const invalidInput = undefined;

    const result = filterStudents(invalidInput, { search: 'budi' });

    expect(result).toEqual([]);
  });
});

describe('calculateStudentStats', () => {
  it('calculates total, average gpa, and sorted major counts', () => {
    const students = [
      { id: 1, major: 'Teknik Informatika', gpa: 3.8 },
      { id: 2, major: 'Sistem Informasi', gpa: 3.6 },
      { id: 3, major: 'Teknik Informatika', gpa: 3.4 },
    ];

    const result = calculateStudentStats(students);

    expect(result.totalStudents).toBe(3);
    expect(result.averageGpa).toBe(3.6);
    expect(result.byMajor).toEqual([
      { major: 'Sistem Informasi', count: 1 },
      { major: 'Teknik Informatika', count: 2 },
    ]);
  });

  it('returns zeroed stats for an empty array', () => {
    const students = [];

    const result = calculateStudentStats(students);

    expect(result).toEqual({
      totalStudents: 0,
      averageGpa: 0,
      byMajor: [],
    });
  });

  it('handles null input without throwing', () => {
    const students = null;

    const result = calculateStudentStats(students);

    expect(result).toEqual({
      totalStudents: 0,
      averageGpa: 0,
      byMajor: [],
    });
  });

  it('ignores non-numeric gpa values when computing average', () => {
    const students = [
      { id: 1, major: 'Ilmu Komputer', gpa: 4.0 },
      { id: 2, major: 'Ilmu Komputer', gpa: 'invalid' },
    ];

    const result = calculateStudentStats(students);

    expect(result.totalStudents).toBe(2);
    expect(result.averageGpa).toBe(4);
    expect(result.byMajor).toEqual([{ major: 'Ilmu Komputer', count: 2 }]);
  });
});
