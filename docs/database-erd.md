# Dokumentasi Skema Basis Data & ERD
## Beasiswa — Ruang Seleksi

Dokumen ini memuat spesifikasi relasi basis data (*Entity-Relationship Diagram*) untuk aplikasi **Beasiswa — Ruang Seleksi** pada PostgreSQL. Sistem memiliki 10 tabel utama yang saling berelasi untuk mendukung siklus seleksi beasiswa secara transparan dan auditable.

---

## Diagram Relasi Entitas (Mermaid ERD)

```mermaid
erDiagram
    users ||--o{ selection_periods : "membuat / memfinalisasi"
    users ||--o{ period_assessors : "ditugaskan sebagai penilai"
    users ||--o{ assessments : "terakhir mengubah nilai"
    users ||--o{ calculation_runs : "menjalankan kalkulasi"
    users ||--o{ audit_logs : "melakukan aksi"

    students ||--o{ applications : "terdaftar sebagai peserta"

    selection_periods ||--o{ period_assessors : "memiliki penilai"
    selection_periods ||--o{ criteria : "memiliki kriteria"
    selection_periods ||--o{ applications : "memuat peserta"
    selection_periods ||--o{ calculation_runs : "memiliki snapshot hasil"
    selection_periods ||--o{ audit_logs : "terkait periode"

    applications ||--o{ assessments : "memiliki nilai kriteria"
    applications ||--o{ calculation_results : "memperoleh hasil"

    criteria ||--o{ assessments : "dinilai pada"

    calculation_runs ||--o{ calculation_results : "menghasilkan peringkat"

    users {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        enum role "admin | assessor"
        varchar remember_token
        timestamp created_at
        timestamp updated_at
    }

    students {
        bigint id PK
        varchar nim UK
        varchar name
        varchar study_program
        timestamp created_at
        timestamp updated_at
    }

    selection_periods {
        bigint id PK
        varchar name
        varchar academic_year
        varchar method "nullable: SAW | TOPSIS"
        integer quota
        varchar status "draft | assessment | finalized"
        integer revision
        bigint created_by FK
        bigint finalized_by FK "nullable"
        timestamp finalized_at "nullable"
        timestamp created_at
        timestamp updated_at
    }

    period_assessors {
        bigint id PK
        bigint selection_period_id FK
        bigint user_id FK
        timestamp created_at
        timestamp updated_at
    }

    criteria {
        bigint id PK
        bigint selection_period_id FK
        varchar code
        varchar name
        varchar type "benefit | cost"
        decimal weight_percent "decimal(8,4)"
        varchar unit "nullable"
        decimal min_value "nullable"
        decimal max_value "nullable"
        boolean integer_only
        integer sort_order
        timestamp created_at
        timestamp updated_at
    }

    applications {
        bigint id PK
        bigint selection_period_id FK
        bigint student_id FK
        timestamp created_at
        timestamp updated_at
    }

    assessments {
        bigint id PK
        bigint application_id FK
        bigint criterion_id FK
        decimal value "nullable, decimal(15,4)"
        bigint updated_by FK
        timestamp created_at
        timestamp updated_at
    }

    calculation_runs {
        bigint id PK
        bigint selection_period_id FK
        integer period_revision
        varchar method "SAW | TOPSIS"
        integer quota_snapshot
        jsonb input_snapshot
        jsonb configuration_snapshot
        jsonb calculation_details
        varchar algorithm_version
        bigint calculated_by FK
        timestamp calculated_at
        timestamp created_at
        timestamp updated_at
    }

    calculation_results {
        bigint id PK
        bigint calculation_run_id FK
        bigint application_id FK "nullable on delete set null"
        jsonb student_identity_snapshot
        decimal score "decimal(20,10)"
        integer rank
        varchar recommendation_status
        timestamp created_at
        timestamp updated_at
    }

    audit_logs {
        bigint id PK
        bigint actor_id FK "nullable"
        varchar action
        varchar entity_type
        bigint entity_id "nullable"
        bigint selection_period_id FK "nullable"
        jsonb metadata "nullable"
        timestamp created_at
    }
```

---

## Penjelasan Detail 10 Tabel

1. **`users`**: Menyimpan akun pengguna (`admin` atau `assessor`). Password disimpan dalam bentuk hash terenkripsi dan tidak pernah dikirim lewat API.
2. **`students`**: Data induk mahasiswa dengan `nim` unik dan ID internal terpisah (`id`). Dilindungi dari penghapusan jika masih terdaftar pada periode aktif atau periode yang sudah difinalisasi (`409 Conflict`).
3. **`selection_periods`**: Menyimpan periode seleksi, metode aktif (`SAW`/`TOPSIS` atau `null`), `quota`, status (`draft`, `assessment`, `finalized`), serta `revision` yang bertambah otomatis setiap kali ada perubahan yang memengaruhi hasil.
4. **`period_assessors`**: Tabel pivot penugasan penilai per periode dengan unique constraint `(selection_period_id, user_id)`.
5. **`criteria`**: Kriteria dimiliki langsung oleh periode (`selection_period_id`) agar perubahan periode baru tidak mengubah periode lama. Unique constraint pada `(selection_period_id, code)`.
6. **`applications`**: Menghubungkan mahasiswa (`student_id`) dengan periode seleksi (`selection_period_id`), dengan unique constraint `(selection_period_id, student_id)`.
7. **`assessments`**: Menyimpan nilai kriteria per peserta (`value` nullable; nilai `null` berarti belum dinilai dan dibedakan dari angka `0`) serta `updated_by` untuk mencatat pengguna terakhir yang mengubah nilai.
8. **`calculation_runs`**: Snapshot perhitungan yang tidak berubah (*immutable snapshot*), menyimpan `period_revision`, `input_snapshot`, `configuration_snapshot`, dan `calculation_details` (matriks awal, normalisasi, terbobot, solusi ideal, D+/D−).
9. **`calculation_results`**: Menyimpan skor akhir presisi penuh (`decimal(20,10)`), peringkat (*competition ranking*), `student_identity_snapshot`, serta `recommendation_status` (`Direkomendasikan`, `Tidak direkomendasikan`, atau `Perlu tinjauan`).
10. **`audit_logs`**: Mencatat aktivitas penting (login, pembuatan/perubahan data, ekspor CSV, perhitungan, dan finalisasi) tanpa menyimpan data sensitif seperti password, token, atau cookie.
