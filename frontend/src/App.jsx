import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useDebounce } from './hooks/useDebounce.js';
import {
  calculateStudentStats,
  filterStudents,
  validateStudentForm,
} from './utils/studentUtils.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api/students';
const EMPTY_FORM = { nim: '', name: '', major: '', semester: '4', gpa: '3.50' };
const PAGE_SIZE = 5;

const StudentRow = memo(function StudentRow({ student, onEdit, onDelete }) {
  return (
    <tr>
      <td>{student.nim}</td>
      <td><strong>{student.name}</strong></td>
      <td>{student.major}</td>
      <td>{student.semester}</td>
      <td>{Number(student.gpa).toFixed(2)}</td>
      <td>
        <div className="row-actions">
          <button type="button" className="btn-secondary btn-sm" onClick={() => onEdit(student)}>
            Edit
          </button>
          <button type="button" className="btn-danger btn-sm del-btn" onClick={() => onDelete(student.id)}>
            Hapus
          </button>
        </div>
      </td>
    </tr>
  );
});

const StudentCard = memo(function StudentCard({ student, onEdit, onDelete }) {
  return (
    <div className="student-card">
      <div className="student-card-head">
        <strong>{student.name}</strong>
        <span>{student.nim}</span>
      </div>
      <div className="student-meta">
        {student.major} | Semester {student.semester} | IPK {Number(student.gpa).toFixed(2)}
      </div>
      <div className="row-actions">
        <button type="button" className="btn-secondary btn-sm flex-1" onClick={() => onEdit(student)}>
          Edit
        </button>
        <button type="button" className="btn-danger btn-sm flex-1" onClick={() => onDelete(student.id)}>
          Hapus
        </button>
      </div>
    </div>
  );
});

export default function App() {
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editId, setEditId] = useState(null);
  const [majorFilter, setMajorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState({ text: '', error: false });

  const debouncedSearch = useDebounce(search, 300);

  const loadStudents = useCallback(async () => {
    const res = await fetch(API_BASE);
    if (res.ok) {
      const body = await res.json();
      setStudents(Array.isArray(body.data) ? body.data : []);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const stats = useMemo(() => calculateStudentStats(students), [students]);

  const filteredStudents = useMemo(
    () => filterStudents(students, { major: majorFilter, search: debouncedSearch }),
    [students, majorFilter, debouncedSearch],
  );

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredStudents.slice(start, start + PAGE_SIZE);
  }, [filteredStudents, currentPage]);

  useEffect(() => {
    setPage(1);
  }, [majorFilter, debouncedSearch]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      const validation = validateStudentForm(form);
      if (!validation.valid) {
        setStatus({ text: validation.errors[0], error: true });
        return;
      }
      const payload = {
        nim: form.nim.trim(),
        name: form.name.trim(),
        major: form.major.trim(),
        semester: Number(form.semester),
        gpa: Number(form.gpa),
      };
      const res = await fetch(editId ? `${API_BASE}/${editId}` : API_BASE, {
        method: editId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatus({ text: err.message || 'Gagal menyimpan data', error: true });
        return;
      }
      setStatus({
        text: editId ? 'Data berhasil diperbarui' : 'Data berhasil ditambahkan',
        error: false,
      });
      setForm(EMPTY_FORM);
      setEditId(null);
      await loadStudents();
    },
    [form, editId, loadStudents],
  );

  const handleEdit = useCallback((s) => {
    setEditId(s.id);
    setForm({
      nim: s.nim,
      name: s.name,
      major: s.major,
      semester: String(s.semester),
      gpa: String(s.gpa),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleDelete = useCallback(
    async (id) => {
      const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setStatus({ text: 'Gagal menghapus data', error: true });
        return;
      }
      setStatus({ text: 'Data berhasil dihapus', error: false });
      await loadStudents();
    },
    [loadStudents],
  );

  const handleCancel = useCallback(() => {
    setEditId(null);
    setForm(EMPTY_FORM);
  }, []);

  return (
    <div className="container">
      <header>
        <div>
          <h1>Student Manager</h1>
          <p className="subtitle">Vite React + NestJS REST API + PostgreSQL + Prisma ORM</p>
        </div>
        <span className="badge">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <ellipse cx="12" cy="5" rx="9" ry="3" />
            <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5" />
            <path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" />
          </svg>
          PostgreSQL Connected
        </span>
      </header>

      <section className="stats-grid" aria-label="Statistik Mahasiswa">
        <div className="card">
          <div className="stat-label">Total Mahasiswa</div>
          <div className="stat-value" id="stat-total">{stats.totalStudents}</div>
        </div>
        <div className="card">
          <div className="stat-label">Rata-rata IPK</div>
          <div className="stat-value" id="stat-gpa">{Number(stats.averageGpa).toFixed(2)}</div>
        </div>
        <div className="card">
          <div className="stat-label">Jumlah Jurusan</div>
          <div className="stat-value" id="stat-majors">{stats.byMajor.length}</div>
        </div>
      </section>

      <main className="layout">
        <section className="card">
          <h2 className="section-title">{editId ? 'Edit Mahasiswa' : 'Tambah Mahasiswa'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="nim">NIM</label>
              <input
                id="nim"
                required
                placeholder="2301001"
                value={form.nim}
                onChange={(e) => setForm({ ...form, nim: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="name">Nama Lengkap</label>
              <input
                id="name"
                required
                placeholder="Budi Santoso"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="major">Jurusan</label>
              <input
                id="major"
                required
                placeholder="Teknik Informatika"
                value={form.major}
                onChange={(e) => setForm({ ...form, major: e.target.value })}
              />
            </div>
            <div className="row-2">
              <div className="field">
                <label htmlFor="semester">Semester</label>
                <input
                  id="semester"
                  type="number"
                  min="1"
                  max="14"
                  required
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="gpa">IPK</label>
                <input
                  id="gpa"
                  type="number"
                  step="0.01"
                  min="0"
                  max="4"
                  required
                  value={form.gpa}
                  onChange={(e) => setForm({ ...form, gpa: e.target.value })}
                />
              </div>
            </div>
            <div className="actions">
              <button type="submit" className="btn-primary" id="submit-btn">
                {editId ? 'Perbarui' : 'Simpan'}
              </button>
              {editId && (
                <button type="button" className="btn-secondary" onClick={handleCancel}>
                  Batal
                </button>
              )}
            </div>
            <div id="status-msg" className={`status-msg${status.error ? ' error' : ''}`} role="status">
              {status.text}
            </div>
          </form>
        </section>

        <section className="card">
          <h2 className="section-title">Daftar Mahasiswa</h2>
          <div className="filters">
            <input
              id="search-input"
              aria-label="Cari mahasiswa berdasarkan NIM atau nama"
              placeholder="Cari NIM atau nama..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              id="major-filter"
              aria-label="Filter berdasarkan jurusan"
              value={majorFilter}
              onChange={(e) => setMajorFilter(e.target.value)}
            >
              <option value="">Semua Jurusan</option>
              {stats.byMajor.map((m) => (
                <option key={m.major} value={m.major}>
                  {m.major} ({m.count})
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>NIM</th>
                  <th>Nama</th>
                  <th>Jurusan</th>
                  <th>Smt</th>
                  <th>IPK</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="table-body">
                {paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">Belum ada data mahasiswa.</td>
                  </tr>
                ) : (
                  paginatedStudents.map((s) => (
                    <StudentRow key={s.id} student={s} onEdit={handleEdit} onDelete={handleDelete} />
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards">
            {paginatedStudents.length === 0 ? (
              <p className="empty-state">Belum ada data mahasiswa.</p>
            ) : (
              paginatedStudents.map((s) => (
                <StudentCard key={s.id} student={s} onEdit={handleEdit} onDelete={handleDelete} />
              ))
            )}
          </div>

          <nav className="pagination" aria-label="Navigasi halaman">
            <span className="pagination-info" id="pagination-info">
              Halaman {currentPage} dari {totalPages} ({filteredStudents.length} data)
            </span>
            <div className="pagination-actions">
              <button
                type="button"
                className="btn-secondary btn-sm"
                id="prev-page"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                id="next-page"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
              </button>
            </div>
          </nav>
        </section>
      </main>
    </div>
  );
}
