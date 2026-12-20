export interface ParseStudentInputDto {
  text: string;
}

export interface NormalizedStudentDraft {
  nim: string;
  name: string;
  major: string;
  semester: number;
  gpa: number;
  usedFallback: boolean;
  warnings: string[];
}

const ALLOWED_MAJORS = [
  'Teknik Informatika',
  'Sistem Informasi',
  'Ilmu Komputer',
  'Teknik Elektro',
  'Manajemen Informatika',
];

export function validateParseStudentInput(body: unknown): {
  valid: boolean;
  text: string;
  error?: string;
} {
  if (!body || typeof body !== 'object') {
    return { valid: false, text: '', error: 'Body request harus berupa objek JSON' };
  }
  const rawText = (body as Record<string, unknown>).text;
  if (typeof rawText !== 'string') {
    return { valid: false, text: '', error: 'Field text wajib berupa string' };
  }
  const text = rawText.trim();
  if (text.length < 5) {
    return { valid: false, text: '', error: 'Teks deskripsi minimal 5 karakter' };
  }
  if (text.length > 500) {
    return { valid: false, text: '', error: 'Teks deskripsi maksimal 500 karakter' };
  }
  return { valid: true, text };
}

function extractJsonObject(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const sliced = JSON.parse(cleaned.slice(start, end + 1));
        if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function normalizeStudentDraft(rawModelOutput: unknown): NormalizedStudentDraft {
  const warnings: string[] = [];
  const parsed = extractJsonObject(rawModelOutput);

  if (!parsed) {
    return {
      nim: '',
      name: '',
      major: 'Teknik Informatika',
      semester: 1,
      gpa: 0,
      usedFallback: true,
      warnings: ['Output AI tidak sesuai format JSON yang diharapkan, nilai fallback diterapkan'],
    };
  }

  let usedFallback = false;

  const rawNim = typeof parsed.nim === 'string' ? parsed.nim.replace(/[^0-9]/g, '').slice(0, 20) : '';
  const nim = rawNim.length >= 5 ? rawNim : '';
  if (!nim) {
    usedFallback = true;
    warnings.push('Field nim tidak valid atau kosong, diisi kosong');
  }

  const rawName = typeof parsed.name === 'string'
    ? parsed.name.replace(/[^\p{L}\s.'-]/gu, '').trim().slice(0, 100)
    : '';
  const isSuspiciousName = !rawName || /^(hacked|pwned|ignore|system|admin)$/i.test(rawName);
  const name = isSuspiciousName ? '' : rawName;
  if (!name) {
    usedFallback = true;
    warnings.push('Field name tidak valid, diisi kosong');
  }

  const rawMajor = typeof parsed.major === 'string'
    ? parsed.major.replace(/[^\p{L}\s-]/gu, '').trim().slice(0, 100)
    : '';
  const matchedMajor = ALLOWED_MAJORS.find(
    (m) => m.toLowerCase() === rawMajor.toLowerCase(),
  );
  const major = matchedMajor ?? (rawMajor.length >= 3 && !/hacked/i.test(rawMajor) ? rawMajor : 'Teknik Informatika');
  if (!matchedMajor && major === 'Teknik Informatika' && rawMajor.toLowerCase() !== 'teknik informatika') {
    usedFallback = true;
    warnings.push('Field major menggunakan nilai fallback Teknik Informatika');
  }

  const numSemester = Number(parsed.semester);
  const semester = Number.isInteger(numSemester) && numSemester >= 1 && numSemester <= 14 ? numSemester : 1;
  if (semester !== numSemester) {
    usedFallback = true;
    warnings.push('Field semester di luar rentang 1-14, menggunakan fallback 1');
  }

  const numGpa = Number(parsed.gpa);
  const gpa = Number.isFinite(numGpa) && numGpa >= 0 && numGpa <= 4 ? Number(numGpa.toFixed(2)) : 0;
  if (!Number.isFinite(numGpa) || numGpa < 0 || numGpa > 4) {
    usedFallback = true;
    warnings.push('Field gpa di luar rentang 0.00-4.00, menggunakan fallback 0');
  }

  return {
    nim,
    name,
    major,
    semester,
    gpa,
    usedFallback,
    warnings,
  };
}
