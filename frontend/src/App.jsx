import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useDebounce } from './hooks/useDebounce.js';
import {
  calculateStudentStats,
  filterStudents,
  validateStudentForm,
} from './utils/studentUtils.js';

const API_BASE = import.meta.env.VITE_API_URL || '/api/students';
const AI_ENDPOINT = import.meta.env.VITE_AI_URL || '/api/ai/parse-student';
const APP_AUTH_TOKEN = import.meta.env.VITE_APP_AUTH_TOKEN || 'student-app-local-token';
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
  const [isAiDraft, setIsAiDraft] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState({ type: '', text: '' });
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

  const handleAiParse = useCallback(async () => {
    if (aiText.trim().length < 5) {
      setAiFeedback({ type: 'error', text: 'Teks deskripsi minimal 5 karakter.' });
      return;
    }
    setAiLoading(true);
    setAiFeedback({ type: '', text: '' });
    try {
      const res = await fetch(AI_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-token': APP_AUTH_TOKEN,
        },
        body: JSON.stringify({ text: aiText }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAiFeedback({
          type: 'error',
          text: body.message || `Gagal memproses permintaan AI (HTTP ${res.status}).`,
        });
        return;
      }
      const draft = body.draft;
      setEditId(null);
      setForm({
        nim: draft.nim ?? '',
        name: draft.name ?? '',
        major: draft.major ?? 'Teknik Informatika',
        semester: String(draft.semester ?? 1),
        gpa: Number(draft.gpa ?? 0).toFixed(2),
      });
      setIsAiDraft(true);
      if (draft.usedFallback) {
        setAiFeedback({
          type: 'warning',
          text: `Draf dinormalisasi dengan nilai fallback: ${(draft.warnings || []).join('; ')}. Periksa kembali lalu klik Simpan.`,
        });
      } else {
        setAiFeedback({
          type: 'info',
          text: 'Draf berhasil diisi oleh AI. Periksa seluruh data lalu klik Simpan untuk menyimpan ke database.',
        });
      }
    } catch {
      setAiFeedback({
        type: 'error',
        text: 'Tidak dapat terhubung ke server backend AI.',
      });
    } finally {
      setAiLoading(false);
    }
  }, [aiText]);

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
      setIsAiDraft(false);
      await loadStudents();
    },
    [form, editId, loadStudents],
  );

  const handleEdit = useCallback((s) => {
    setEditId(s.id);
    setIsAiDraft(false);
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
    setIsAiDraft(false);
    setForm(EMPTY_FORM);
  }, []);

  return (
    <div className="container">
      <header>
        <div>
          <h1>Student Manager</h1>
          <p className="subtitle">Vite React + NestJS REST API + PostgreSQL + Prisma ORM + AI Draft</p>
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
        <div className="left-col">
          <section className="card ai-card">
            <h2 className="section-title">Isi Draf dengan AI</h2>
            <p className="ai-hint">
              Masukkan deskripsi teks bebas. AI hanya mengisi draf form dan tidak langsung menyimpan ke database.
            </p>
            <div className="field">
              <label htmlFor="ai-prompt">Deskripsi Mahasiswa</label>
              <textarea
                id="ai-prompt"
                rows="3"
                placeholder="Contoh: Mahasiswa baru Raka Wijaya NIM 2301099 Teknik Informatika semester 4 IPK 3.82"
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
              />
            </div>
            <button
              type="button"
              id="ai-generate-btn"
              className="btn-secondary btn-full"
              disabled={aiLoading}
              onClick={handleAiParse}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
              </svg>
              {aiLoading ? 'Memproses AI...' : 'Buat Draf dengan AI'}
            </button>
            {aiFeedback.text && (
              <div id="ai-feedback" className={`ai-feedback ${aiFeedback.type}`} role="status">
                {aiFeedback.text}
              </div>
            )}
          </section>

          <section className="card">
            <div className="form-header">
              <h2 className="section-title">{editId ? 'Edit Mahasiswa' : 'Tambah Mahasiswa'}</h2>
              {isAiDraft && <span className="draft-pill" id="draft-pill">Draf AI - Belum Disimpan</span>}
            </div>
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
                {(editId || isAiDraft) && (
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
        </div>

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
