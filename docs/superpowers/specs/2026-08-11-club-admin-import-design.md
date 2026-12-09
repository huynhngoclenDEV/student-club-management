# Club Admin Import — Design Spec

**Date:** 2026-08-11  
**Scope:** Admin Clubs page — downloadable import templates + bulk import dialog  
**Status:** Approved for implementation planning

## Problem

Admins must create clubs one-by-one via `ClubFormDialog`. Seeding dozens of clubs (name + card-back intro text) is slow. There is no reusable import template or bulk-create flow in the admin UI.

## Goal

Let admins **download CSV/JSON templates** and **import many clubs at once** on `/admin/clubs`, filling `name` and card-back `description` quickly. Images are attached later via the existing edit form.

## Non-goals

- No image upload during import (phase 1)
- No new database columns or schema changes
- No separate `/admin/clubs/import` route
- No update-in-place for existing clubs (duplicates are errors)
- No heavy CSV/Excel libraries (keep parser small)

## Decisions (locked)

| Topic | Choice |
|-------|--------|
| File formats | Both CSV and JSON templates + accept both on upload |
| Images | Skip in import; attach later via “Sửa” |
| Duplicate `name` (DB or within file) | Error that row; do not import it |
| Optional fields | `type` (default `STUDENT`), `faculty`, `facebookUrl` |

## Template schema

Files live under `frontend/public/templates/`:

- `clubs-import-template.csv`
- `clubs-import-template.json`

| Field | Required | Notes |
|-------|----------|--------|
| `name` | yes | Club display name; must be unique |
| `description` | yes | Card-back body (plain text or simple HTML string), e.g. `Người liên hệ: …. Trực thuộc ….` |
| `type` | no | `STUDENT` \| `FACULTY`; default `STUDENT` |
| `faculty` | no | Affiliation label when useful (esp. `FACULTY`) |
| `facebookUrl` | no | Optional Facebook URL |

Example JSON:

```json
[
  {
    "name": "Câu Lạc bộ Văn nghệ",
    "description": "Người liên hệ: Nguyễn Thị Quỳnh Như, Nguyễn Gia Huy. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.",
    "type": "STUDENT"
  }
]
```

CSV uses the same column headers. Templates include 1–2 sample rows matching the card-back copy style already used in seed data.

## UI & flow

On `frontend/src/pages/admin/Clubs/index.tsx`, next to “Thêm câu lạc bộ”:

1. **Tải mẫu** — dropdown/links to download CSV and JSON templates from `/templates/…`.
2. **Import** — opens `ClubImportDialog`.

Dialog steps:

1. Choose `.csv` or `.json` file.
2. Parse client-side → show preview table (`name`, `description` snippet, `type`, validation status).
3. Validate each row:
   - missing `name` or `description`
   - invalid `type`
   - duplicate `name` within the file
   - duplicate `name` against existing clubs (load all existing club names once before validate — not only the current paginated table page)
4. Invalid rows marked with reason; they are **not** imported.
5. On confirm: create each valid row via existing `clubApi.createClub` / `useCreateClub` (sequential or small batch).
6. Result summary: counts of success / skipped-error; refresh clubs table; toast or inline report.

## Technical approach

1. Static templates in `frontend/public/templates/`.
2. New `ClubImportDialog` beside `ClubFormDialog` (same modal pattern as admin today).
3. Small parsers:
   - JSON: `JSON.parse` → array of objects
   - CSV: minimal header-aware parser (quoted fields, commas); no papaparse/xlsx unless later needed
4. Shared row type aligned with `ClubInput` minus `image`.
5. Reuse create mutation; no bulk RPC required.
6. Map `description` straight into `clubs.description` (rendered on card back as today).

## Files likely touched

- `frontend/public/templates/clubs-import-template.csv` (new)
- `frontend/public/templates/clubs-import-template.json` (new)
- `frontend/src/components/forms/ClubImportDialog.tsx` (new)
- `frontend/src/lib/import/clubImport.ts` (new — parse + validate helpers)
- `frontend/src/pages/admin/Clubs/index.tsx` (wire buttons + dialog)
- Optionally thin helpers in `frontend/src/lib/types.ts` if an `ClubImportRow` type is useful

## Error handling

- Unreadable / wrong-shaped file → dialog error, no partial create.
- Per-row validation failures → listed in preview; excluded from create.
- API failure mid-import → continue remaining valid rows; report which names succeeded/failed so one failure does not discard the rest of the batch.

## Success criteria

- Admin can download CSV and JSON samples with the documented columns
- Admin can import a filled file and create multiple clubs without using the single-create form for each
- Duplicate names (file or DB) never create a second club; those rows surface as errors
- Card back on the homepage shows imported `description` as today
- Images remain optional and editable afterward via existing edit dialog
- No schema migration required

## Out of scope (later)

- Importing / matching image files by filename
- Upsert / update-existing-by-name mode
- Excel (`.xlsx`) support
- Dedicated import history page
