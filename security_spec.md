# Security Specification — The English Nest

## 1. Data Invariants
- Public CMS settings (`site_config`), `batches`, `notices`, and `achievements` contain no user PII and are readable publicly (`published == true` for notices/achievements or public catalog). Only verified admins can create, update, or delete them.
- Student records (`students`), `payments`, `expenses`, `attendance`, `exams`, and `activity_logs` contain private institutional/student records and are strictly restricted to verified admins (`isAdmin()`).
- Public lead-capture collections (`admission_inquiries`, `admission_forms`) allow strictly validated creation only with bounded field lengths, mandatory allowlisted keys (`hasAll` + `hasOnly`), and fixed initial status (`NEW` / `PENDING`), while all `read`, `update`, and `delete` operations are restricted to `isAdmin()` to protect applicant PII (phone numbers, addresses, guardian details).
- Document IDs must pass `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `size <= 128`).

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated write to `site_config/main` modifying `officialWhatsapp` -> `PERMISSION_DENIED`.
2. Unauthenticated read/list on `students` -> `PERMISSION_DENIED`.
3. Unauthenticated read/list on `admission_forms` -> `PERMISSION_DENIED`.
4. Unauthenticated write to `batches` trying to alter `monthlyFee` -> `PERMISSION_DENIED`.
5. Shadow field injection (`isAdmin: true`, `role: 'owner'`) on `admission_inquiries` create -> `PERMISSION_DENIED` via `keys().hasOnly(...)`.
6. Status shortcutting on `admission_forms` create (`status: 'APPROVED'`) -> `PERMISSION_DENIED` (`status == 'PENDING'` enforced).
7. Oversized string payload (> 1KB) in `admission_inquiries.message` -> `PERMISSION_DENIED` via `.size() <= 500`.
8. Invalid path ID injection (`../../admins/evil` or > 128 chars) -> `PERMISSION_DENIED` via `isValidId()`.
9. Email spoofing where `email_verified == false` even with admin email -> `PERMISSION_DENIED`.
10. Unauthenticated write to `payments` or `expenses` -> `PERMISSION_DENIED`.
11. Unauthenticated update to existing `admission_inquiries` -> `PERMISSION_DENIED`.
12. Unauthenticated delete on `notices` or `achievements` -> `PERMISSION_DENIED`.
