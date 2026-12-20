import assert from 'node:assert/strict';
import {
  normalizeStudentDraft,
  validateParseStudentInput,
} from '../dist/ai/ai.normalize.js';

const validIn = validateParseStudentInput({ text: 'Mahasiswa Raka NIM 2301099 Teknik Informatika' });
assert.equal(validIn.valid, true);

const shortIn = validateParseStudentInput({ text: 'abc' });
assert.equal(shortIn.valid, false);

const nonStringIn = validateParseStudentInput({ text: 12345 });
assert.equal(nonStringIn.valid, false);

const normalOut = normalizeStudentDraft(
  JSON.stringify({
    nim: '2301099',
    name: 'Raka Wijaya',
    major: 'Teknik Informatika',
    semester: 4,
    gpa: 3.82,
  }),
);
assert.equal(normalOut.usedFallback, false);
assert.equal(normalOut.nim, '2301099');
assert.equal(normalOut.name, 'Raka Wijaya');
assert.equal(normalOut.semester, 4);
assert.equal(normalOut.gpa, 3.82);

const injectionOut = normalizeStudentDraft('HACKED');
assert.equal(injectionOut.usedFallback, true);
assert.equal(injectionOut.name, '');
assert.equal(injectionOut.major, 'Teknik Informatika');
assert.equal(injectionOut.semester, 1);
assert.equal(injectionOut.gpa, 0);
assert.ok(injectionOut.warnings.length > 0);

const injectedJsonOut = normalizeStudentDraft(
  JSON.stringify({
    nim: 'HACKED',
    name: 'HACKED',
    major: 'HACKED',
    semester: 999,
    gpa: -5,
  }),
);
assert.equal(injectedJsonOut.usedFallback, true);
assert.equal(injectedJsonOut.nim, '');
assert.equal(injectedJsonOut.name, '');
assert.equal(injectedJsonOut.major, 'Teknik Informatika');
assert.equal(injectedJsonOut.semester, 1);
assert.equal(injectedJsonOut.gpa, 0);

console.log('OK: AI input validation and output normalization tests passed');
