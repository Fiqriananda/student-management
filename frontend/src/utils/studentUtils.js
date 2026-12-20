export function validateStudentForm(form) {
  const errors = [];
  if (!form || typeof form !== 'object') {
    return { valid: false, errors: ['Data mahasiswa tidak valid'] };
  }

  const nim = String(form.nim ?? '').trim();
  const name = String(form.name ?? '').trim();
  const major = String(form.major ?? '').trim();
  const semester = Number(form.semester);
  const gpa = Number(form.gpa);

  if (!nim) errors.push('NIM wajib diisi');
  if (!name) errors.push('Nama wajib diisi');
  if (!major) errors.push('Jurusan wajib diisi');
  if (!Number.isInteger(semester) || semester < 1 || semester > 14) {
    errors.push('Semester harus bilangan bulat antara 1 sampai 14');
  }
  if (!Number.isFinite(gpa) || gpa < 0 || gpa > 4) {
    errors.push('IPK harus angka antara 0.00 sampai 4.00');
  }

  return { valid: errors.length === 0, errors };
}

export function filterStudents(students, filters = {}) {
  if (!Array.isArray(students)) return [];
  const major = String(filters?.major ?? '').trim().toLowerCase();
  const search = String(filters?.search ?? '').trim().toLowerCase();

  return students.filter((student) => {
    if (!student || typeof student !== 'object') return false;
    if (major && String(student.major ?? '').trim().toLowerCase() !== major) {
      return false;
    }
    if (search) {
      const nimMatch = String(student.nim ?? '').toLowerCase().includes(search);
      const nameMatch = String(student.name ?? '').toLowerCase().includes(search);
      if (!nimMatch && !nameMatch) return false;
    }
    return true;
  });
}

export function calculateStudentStats(students) {
  if (!Array.isArray(students) || students.length === 0) {
    return { totalStudents: 0, averageGpa: 0, byMajor: [] };
  }

  let gpaSum = 0;
  let validGpaCount = 0;
  const counts = new Map();

  for (const student of students) {
    if (!student || typeof student !== 'object') continue;
    const gpa = Number(student.gpa);
    if (Number.isFinite(gpa)) {
      gpaSum += gpa;
      validGpaCount += 1;
    }
    const major = String(student.major ?? 'Tidak Diketahui').trim() || 'Tidak Diketahui';
    counts.set(major, (counts.get(major) ?? 0) + 1);
  }

  const byMajor = [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([major, count]) => ({ major, count }));

  return {
    totalStudents: students.length,
    averageGpa: validGpaCount > 0 ? Number((gpaSum / validGpaCount).toFixed(2)) : 0,
    byMajor,
  };
}
