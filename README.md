# Student Manager - Vite React + NestJS REST API + PostgreSQL + Prisma ORM

Aplikasi web fullstack manajemen data mahasiswa yang terdiri dari folder `frontend` (Vite + React) dan folder `backend` (NestJS + Prisma ORM + PostgreSQL) sehingga seluruh data tersimpan secara permanen di basis data, dilengkapi unit testing Vitest dan optimisasi performa frontend.

## Fitur Utama

- Operasi CRUD lengkap (Create, Read, Update, Delete) untuk entitas `Student` melalui Prisma Client.
- Query lanjutan berupa filter berdasarkan jurusan (`where`) dan pencarian NIM/nama pada `GET /api/students`.
- Endpoint statistik (`GET /api/students/stats`) menggunakan `count`, `aggregate`, dan `groupBy` untuk menampilkan total mahasiswa, rata-rata IPK, serta jumlah mahasiswa per jurusan.
- Antarmuka web Vite + React responsif untuk tampilan desktop dan mobile dengan debounced search, pagination, dan memoization.
- Unit test menggunakan Vitest untuk logika murni frontend dengan pola Arrange-Act-Assert.
- Integrasi AI Gemini API di backend (`POST /api/ai/parse-student`) dengan guard autentikasi, validasi input, normalisasi output, dan alur human-in-the-loop di frontend.

## Teknologi

- Frontend: Vite, React 19, Vitest, CSS responsif
- Backend: NestJS (TypeScript, Express), Prisma ORM v6 (`prisma`, `@prisma/client`)
- Database: PostgreSQL 16 (Docker Compose)

## Struktur Proyek

```text
bab10-prisma-api/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.mjs
│   ├── src/
│   │   ├── prisma/
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   ├── students/
│   │   │   ├── students.controller.ts
│   │   │   ├── students.module.ts
│   │   │   └── students.service.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/
│   │   └── crud.test.mjs
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── public/
│   │   └── robots.txt
│   ├── src/
│   │   ├── hooks/
│   │   │   └── useDebounce.js
│   │   ├── utils/
│   │   │   ├── studentUtils.js
│   │   │   └── studentUtils.test.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   └── screenshots/
│       ├── 01-desktop-dashboard.png
│       ├── 02-mobile-dashboard.png
│       ├── 03-crud-create-desktop.png
│       ├── 04-filter-and-stats.png
│       ├── 05-api-stats-json.png
│       ├── 06-vitest-unit-test.png
│       ├── 07-lighthouse-before.png
│       ├── 08-lighthouse-after.png
│       ├── 09-desktop-optimized.png
│       └── 10-mobile-optimized.png
├── docker-compose.yml
└── README.md
```

## Cara Menjalankan

### 1. Jalankan PostgreSQL

```bash
docker compose up -d
```

### 2. Jalankan Backend (NestJS + Prisma)

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev --name init
node prisma/seed.mjs
npm run build
npm start
```

Server backend berjalan di `http://localhost:3001`.

### 3. Jalankan Frontend (Vite + React) dan Unit Test

```bash
cd frontend
npm install
npm test
npm run dev
```

Aplikasi frontend berjalan di `http://localhost:5173` dan meneruskan request `/api` ke backend `http://localhost:3001`.

## Daftar Endpoint API

| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| GET | `/api/students` | Menampilkan seluruh data mahasiswa. Mendukung query `?major=...` dan `?search=...` |
| GET | `/api/students/stats` | Menampilkan total mahasiswa, rata-rata IPK, dan jumlah per jurusan |
| GET | `/api/students/:id` | Menampilkan detail 1 mahasiswa berdasarkan ID |
| POST | `/api/students` | Menambahkan data mahasiswa baru |
| PATCH | `/api/students/:id` | Memperbarui data mahasiswa berdasarkan ID |
| DELETE | `/api/students/:id` | Menghapus data mahasiswa berdasarkan ID |
| POST | `/api/ai/parse-student` | Mengubah teks deskripsi bebas menjadi draf data mahasiswa terstruktur via Gemini API (memerlukan header `x-api-token`) |

## Tugas 12: Unit Testing dan Optimisasi Performa

### 1. Kontrak Fungsi JavaScript Murni (`frontend/src/utils/studentUtils.js`)

1. `validateStudentForm(form)`
   - Seharusnya: mengembalikan `{ valid: true, errors: [] }` jika `nim`, `name`, `major` terisi, `semester` bilangan bulat 1 sampai 14, dan `gpa` angka 0.00 sampai 4.00.
   - Tidak seharusnya: meloloskan field kosong, semester di luar rentang, IPK di luar 0 sampai 4, atau melempar error ketika menerima input `null` atau bukan objek.

2. `filterStudents(students, { major, search })`
   - Seharusnya: menyaring daftar mahasiswa berdasarkan jurusan (case-insensitive) dan kecocokan substring pada `nim` atau `name`, serta mengembalikan seluruh data jika filter kosong.
   - Tidak seharusnya: mengubah array asli atau melempar error ketika menerima input `undefined` atau bukan array.

3. `calculateStudentStats(students)`
   - Seharusnya: menghitung `totalStudents`, `averageGpa` (dibulatkan 2 desimal), dan daftar `byMajor` yang terurut alfabetis.
   - Tidak seharusnya: menghasilkan `NaN` pada array kosong, rusak karena nilai `gpa` tidak valid, atau melempar error saat input `null`.

### 2. Unit Testing dengan Vitest (`frontend/src/utils/studentUtils.test.js`)

Total 12 test case (4 test per fungsi) mengikuti pola Arrange-Act-Assert yang mencakup kasus normal (happy path) dan kasus tepi/input tidak valid. Seluruh 12 test lulus (hijau) saat dijalankan dengan `npm test`.

![Hasil Unit Test Vitest](docs/screenshots/06-vitest-unit-test.png)

### 3. Audit Performa Sebelum Optimisasi (Lighthouse)

Rekomendasi teratas yang ditemukan pada audit awal:
1. Render-blocking requests dan network dependency tree pada pemuatan awal halaman (Speed Index 1.3 s, Total Blocking Time 10 ms).
2. Masalah aksesibilitas: elemen `<select>` filter jurusan belum memiliki label yang terasosiasi (`select-name`) dan rasio kontras teks sekunder kurang tinggi (`color-contrast`).
3. Masalah Best Practices dan SEO: console error akibat favicon belum tersedia, dokumen belum memiliki `<meta name="description">`, serta `robots.txt` belum tersedia.

![Audit Lighthouse Sebelum Optimisasi](docs/screenshots/07-lighthouse-before.png)

### 4. Optimisasi yang Diterapkan

1. **Debouncing input pencarian (`frontend/src/hooks/useDebounce.js`)**: menunda pemrosesan filter pencarian selama 300 ms agar pengetikan cepat tidak memicu komputasi filter berulang di setiap ketikan.
2. **Menghindari render ulang berlebihan di React (`frontend/src/App.jsx`)**: membungkus `StudentRow` dan `StudentCard` dengan `React.memo`, menggunakan `key={s.id}` yang stabil, `useMemo` untuk statistik, hasil filter, dan slice halaman, serta `useCallback` untuk handler aksi.
3. **Pagination (`PAGE_SIZE = 5`)**: membatasi jumlah baris/kartu DOM yang dirender sekaligus menjadi 5 data per halaman dengan tombol navigasi Sebelumnya dan Berikutnya.
4. **Perbaikan Aksesibilitas, Best Practices, dan SEO**: menambahkan `aria-label` pada input pencarian dan select filter, meningkatkan rasio kontras warna teks sekunder (`#4b5563`), menambahkan inline SVG favicon, `<meta name="description">`, dan `public/robots.txt`.

### 5. Perbandingan Audit Sebelum vs Sesudah Optimisasi

| Kategori / Metrik | Sebelum | Sesudah | Perubahan |
| --- | --- | --- | --- |
| Performance | 100 | 100 | Stabil 100 |
| Accessibility | 89 | 100 | +11 |
| Best Practices | 96 | 100 | +4 |
| SEO | 82 | 100 | +18 |
| Total Blocking Time (TBT) | 10 ms | 0 ms | -10 ms |
| Speed Index | 1.3 s | 0.8 s | -0.5 s |
| First Contentful Paint (FCP) | 0.8 s | 0.8 s | Stabil |
| Cumulative Layout Shift (CLS) | 0 | 0 | Stabil |

**Dampak perubahan**: Pagination menurunkan jumlah node DOM yang dirender di layar dari seluruh daftar menjadi maksimal 5 item per halaman, sementara `React.memo`, `useMemo`, `useCallback`, dan debouncing 300 ms mencegah re-render dan komputasi ulang yang tidak perlu saat pengguna mengetik atau berpindah halaman, sehingga Total Blocking Time turun ke 0 ms dan Speed Index membaik dari 1.3 s menjadi 0.8 s. Perbaikan label aksesibilitas, kontras warna, favicon SVG, meta description, dan `robots.txt` menaikkan skor Accessibility, Best Practices, dan SEO menjadi 100.

![Audit Lighthouse Sesudah Optimisasi](docs/screenshots/08-lighthouse-after.png)

## Dokumentasi Screenshot Aplikasi

### Tampilan Desktop Setelah Optimisasi (1440x900)

![Tampilan Desktop Setelah Optimisasi](docs/screenshots/09-desktop-optimized.png)

### Tampilan Mobile Setelah Optimisasi (390x844)

![Tampilan Mobile Setelah Optimisasi](docs/screenshots/10-mobile-optimized.png)

### Dokumentasi Tahap Sebelumnya (CRUD, Filter, dan API)

![Tampilan Desktop Awal](docs/screenshots/01-desktop-dashboard.png)

![Tampilan Mobile Awal](docs/screenshots/02-mobile-dashboard.png)

![Pengujian Create](docs/screenshots/03-crud-create-desktop.png)

![Filter dan Statistik](docs/screenshots/04-filter-and-stats.png)

![Response JSON Statistik](docs/screenshots/05-api-stats-json.png)

## Tugas 13: Integrasi Layanan AI Berbasis API

Laporan lengkap (diagram arsitektur dan trust boundary, analisis OWASP Top 10 for LLM Applications, dan keputusan desain) tersedia di [docs/LAPORAN_PEKAN_13.md](docs/LAPORAN_PEKAN_13.md) dan versi PDF di [docs/LAPORAN_PEKAN_13.pdf](docs/LAPORAN_PEKAN_13.pdf).

### Ringkasan Fitur AI

- Endpoint backend `POST /api/ai/parse-student` memanggil Gemini API menggunakan `GEMINI_API_KEY` yang hanya disimpan di `backend/.env`.
- Endpoint dilindungi `AiAuthGuard` (`x-api-token`), validasi input (`validateParseStudentInput`), dan normalisasi output dengan fallback (`normalizeStudentDraft`).
- Frontend menerapkan prinsip human-in-the-loop: hasil AI hanya mengisi form sebagai draf (**Draf AI - Belum Disimpan**) dan tidak tersimpan ke database sebelum pengguna menekan tombol **Simpan**.

### Screenshot Pengujian AI

#### 1. Pengujian API Key Tidak Valid (Pesan Error Jelas, Tanpa Crash)

![Pengujian API Key Tidak Valid](docs/screenshots/11-ai-invalid-key-error.png)

#### 2. Pengujian Prompt Injection (Ternormalisasi ke Nilai Fallback Aman)

![Pengujian Prompt Injection](docs/screenshots/12-ai-prompt-injection-safe.png)

#### 3. Pengujian Normal (Draf AI Human-in-the-Loop)

![Pengujian Draf AI Human-in-the-Loop](docs/screenshots/13-ai-draft-human-in-loop.png)
