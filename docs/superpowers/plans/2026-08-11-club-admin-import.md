# Club Admin Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let admins download CSV/JSON club templates and bulk-import clubs (name + card-back description) from `/admin/clubs`, skipping duplicates with clear errors; images stay manual via edit.

**Architecture:** Static templates under `frontend/public/templates/`. Pure parse/validate helpers in `frontend/src/lib/import/clubImport.ts`. A `ClubImportDialog` previews rows, validates against existing names from a new `clubApi.listClubNames()`, then creates valid rows via existing `clubApi.createClub`. Wire download + Import buttons on the Clubs admin page.

**Tech Stack:** React 19, TypeScript, existing Dialog/Button/Table UI, Supabase via `clubApi`, no new CSV/Excel libraries.

## Global Constraints

- Both CSV and JSON templates + accept both on upload
- No image upload during import
- Duplicate `name` (within file or vs DB) → error that row; do not import it
- Optional fields: `type` (default `STUDENT`), `faculty`, `facebookUrl`
- No schema migration; no new admin route
- Continue remaining rows if one create fails; report per-row results
- Frontend has no unit test runner; verify with `npm run build` + manual UI checklist
- Only commit when the user explicitly asks (skip commit steps otherwise)

---

## File map

| File | Responsibility |
|------|----------------|
| `frontend/public/templates/clubs-import-template.csv` | Downloadable CSV sample |
| `frontend/public/templates/clubs-import-template.json` | Downloadable JSON sample |
| `frontend/src/lib/import/clubImport.ts` | Parse CSV/JSON + validate rows |
| `frontend/src/lib/api/clubs.ts` | Add `listClubNames()` for duplicate checks |
| `frontend/src/components/forms/ClubImportDialog.tsx` | File pick → preview → confirm import |
| `frontend/src/pages/admin/Clubs/index.tsx` | Tải mẫu + Import buttons + dialog |

---

### Task 1: Static import templates

**Files:**
- Create: `frontend/public/templates/clubs-import-template.csv`
- Create: `frontend/public/templates/clubs-import-template.json`
- Spec: `docs/superpowers/specs/2026-08-11-club-admin-import-design.md`

**Interfaces:**
- Consumes: none
- Produces: public URLs `/templates/clubs-import-template.csv` and `/templates/clubs-import-template.json`

- [ ] **Step 1: Create the templates directory and CSV sample**

Create `frontend/public/templates/clubs-import-template.csv`:

```csv
name,description,type,faculty,facebookUrl
"Câu Lạc bộ Văn nghệ","Người liên hệ: Nguyễn Thị Quỳnh Như, Nguyễn Gia Huy. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.",STUDENT,,
"CLB IT","Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.",FACULTY,"Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số",
```

- [ ] **Step 2: Create the JSON sample**

Create `frontend/public/templates/clubs-import-template.json`:

```json
[
  {
    "name": "Câu Lạc bộ Văn nghệ",
    "description": "Người liên hệ: Nguyễn Thị Quỳnh Như, Nguyễn Gia Huy. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.",
    "type": "STUDENT"
  },
  {
    "name": "CLB IT",
    "description": "Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.",
    "type": "FACULTY",
    "faculty": "Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số"
  }
]
```

- [ ] **Step 3: Verify templates are served in dev**

With `npm run dev` running, open:
- `http://localhost:<port>/templates/clubs-import-template.csv`
- `http://localhost:<port>/templates/clubs-import-template.json`

Expected: file downloads or raw content shown (not 404).

---

### Task 2: Parse + validate helpers

**Files:**
- Create: `frontend/src/lib/import/clubImport.ts`

**Interfaces:**
- Consumes: none (pure functions)
- Produces:

```ts
export type ClubImportRaw = {
  name?: string;
  description?: string;
  type?: string;
  faculty?: string;
  facebookUrl?: string;
};

export type ClubImportValidRow = {
  name: string;
  description: string;
  type: 'STUDENT' | 'FACULTY';
  faculty?: string;
  facebookUrl?: string;
};

export type ClubImportRowResult = {
  index: number; // 0-based data row index
  raw: ClubImportRaw;
  ok: boolean;
  errors: string[];
  value?: ClubImportValidRow;
};

export function parseClubImportJson(text: string): ClubImportRaw[];
export function parseClubImportCsv(text: string): ClubImportRaw[];
export function parseClubImportFile(filename: string, text: string): ClubImportRaw[];
export function validateClubImportRows(
  rows: ClubImportRaw[],
  existingNames: Set<string>
): ClubImportRowResult[];
```

- [ ] **Step 1: Implement `clubImport.ts`**

Create `frontend/src/lib/import/clubImport.ts` with this full implementation:

```ts
export type ClubImportRaw = {
  name?: string;
  description?: string;
  type?: string;
  faculty?: string;
  facebookUrl?: string;
};

export type ClubImportValidRow = {
  name: string;
  description: string;
  type: 'STUDENT' | 'FACULTY';
  faculty?: string;
  facebookUrl?: string;
};

export type ClubImportRowResult = {
  index: number;
  raw: ClubImportRaw;
  ok: boolean;
  errors: string[];
  value?: ClubImportValidRow;
};

function normalizeKey(key: string): string {
  return key.trim().replace(/^\uFEFF/, '');
}

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, '');
}

/** Minimal RFC4180-ish CSV parser: supports quotes and commas inside quotes. */
export function parseCsv(text: string): string[][] {
  const input = stripBom(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let i = 0;
  let inQuotes = false;

  while (i < input.length) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      cell += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (ch === ',') {
      row.push(cell);
      cell = '';
      i += 1;
      continue;
    }
    if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
      continue;
    }
    if (ch === '\r') {
      i += 1;
      continue;
    }
    cell += ch;
    i += 1;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function parseClubImportJson(text: string): ClubImportRaw[] {
  const data = JSON.parse(stripBom(text));
  if (!Array.isArray(data)) {
    throw new Error('JSON phải là một mảng các object CLB');
  }
  return data.map((item) => {
    if (!item || typeof item !== 'object') {
      return {};
    }
    const o = item as Record<string, unknown>;
    return {
      name: o.name != null ? String(o.name) : undefined,
      description: o.description != null ? String(o.description) : undefined,
      type: o.type != null ? String(o.type) : undefined,
      faculty: o.faculty != null ? String(o.faculty) : undefined,
      facebookUrl: o.facebookUrl != null ? String(o.facebookUrl) : undefined,
    };
  });
}

export function parseClubImportCsv(text: string): ClubImportRaw[] {
  const table = parseCsv(text);
  if (table.length < 2) {
    throw new Error('CSV cần header và ít nhất 1 dòng dữ liệu');
  }
  const headers = table[0].map((h) => normalizeKey(h));
  const required = ['name', 'description'];
  for (const key of required) {
    if (!headers.includes(key)) {
      throw new Error(`CSV thiếu cột bắt buộc: ${key}`);
    }
  }

  return table.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    return {
      name: obj.name || undefined,
      description: obj.description || undefined,
      type: obj.type || undefined,
      faculty: obj.faculty || undefined,
      facebookUrl: obj.facebookUrl || undefined,
    };
  });
}

export function parseClubImportFile(filename: string, text: string): ClubImportRaw[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.json')) return parseClubImportJson(text);
  if (lower.endsWith('.csv')) return parseClubImportCsv(text);
  throw new Error('Chỉ hỗ trợ file .csv hoặc .json');
}

function normName(name: string): string {
  return name.trim().toLocaleLowerCase('vi');
}

export function validateClubImportRows(
  rows: ClubImportRaw[],
  existingNames: Set<string>
): ClubImportRowResult[] {
  const existingNorm = new Set([...existingNames].map(normName));
  const seenInFile = new Set<string>();

  return rows.map((raw, index) => {
    const errors: string[] = [];
    const name = raw.name?.trim() ?? '';
    const description = raw.description?.trim() ?? '';
    const typeRaw = (raw.type?.trim() || 'STUDENT').toUpperCase();
    const faculty = raw.faculty?.trim() || undefined;
    const facebookUrl = raw.facebookUrl?.trim() || undefined;

    if (!name) errors.push('Thiếu name');
    if (!description) errors.push('Thiếu description');
    if (typeRaw !== 'STUDENT' && typeRaw !== 'FACULTY') {
      errors.push('type phải là STUDENT hoặc FACULTY');
    }

    if (name) {
      const key = normName(name);
      if (seenInFile.has(key)) errors.push('Trùng name trong file');
      else seenInFile.add(key);
      if (existingNorm.has(key)) errors.push('Trùng name với CLB đã có');
    }

    if (errors.length > 0) {
      return { index, raw, ok: false, errors };
    }

    return {
      index,
      raw,
      ok: true,
      errors: [],
      value: {
        name,
        description,
        type: typeRaw as 'STUDENT' | 'FACULTY',
        ...(faculty ? { faculty } : {}),
        ...(facebookUrl ? { facebookUrl } : {}),
      },
    };
  });
}
```

- [ ] **Step 2: Smoke-check helpers in Node/browser console (optional)**

In Vite browser console after temporarily exporting, or by reading the file for TypeScript errors:

Run from `frontend/`:

```bash
npx tsc -b --pretty false
```

Expected: no errors related to `clubImport.ts` (other pre-existing errors aside).

---

### Task 3: `clubApi.listClubNames`

**Files:**
- Modify: `frontend/src/lib/api/clubs.ts`

**Interfaces:**
- Consumes: `supabase` client already in file
- Produces: `clubApi.listClubNames(): Promise<string[]>` — all club names (for duplicate validation; not paginated)

- [ ] **Step 1: Add `listClubNames` to `clubApi`**

In `frontend/src/lib/api/clubs.ts`, add this method inside the `clubApi` object (e.g. after `getClubs`):

```ts
  listClubNames: async (): Promise<string[]> => {
    const { data, error } = await supabase.from('clubs').select('name');
    if (error) throw new Error(error.message);
    return ((data as { name: string }[] | null) ?? []).map((r) => r.name);
  },
```

- [ ] **Step 2: Typecheck**

Run from `frontend/`:

```bash
npx tsc -b --pretty false
```

Expected: clean for this change.

---

### Task 4: `ClubImportDialog`

**Files:**
- Create: `frontend/src/components/forms/ClubImportDialog.tsx`
- Consumes: Dialog/Button/Table UI, `parseClubImportFile`, `validateClubImportRows`, `clubApi.listClubNames`, `clubApi.createClub`

**Interfaces:**
- Produces:

```ts
interface ClubImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void; // parent refetch
}
```

- [ ] **Step 1: Create the dialog component**

Create `frontend/src/components/forms/ClubImportDialog.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../ui/Dialog';
import Button from '../ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { clubApi } from '../../lib/api/clubs';
import {
  parseClubImportFile,
  validateClubImportRows,
  type ClubImportRowResult,
} from '../../lib/import/clubImport';

interface ClubImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: () => void;
}

type ImportRunResult = {
  name: string;
  ok: boolean;
  message: string;
};

export default function ClubImportDialog({ open, onOpenChange, onImported }: ClubImportDialogProps) {
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<ClubImportRowResult[]>([]);
  const [parseError, setParseError] = useState('');
  const [loadingNames, setLoadingNames] = useState(false);
  const [importing, setImporting] = useState(false);
  const [runResults, setRunResults] = useState<ImportRunResult[] | null>(null);

  useEffect(() => {
    if (!open) {
      setFileName('');
      setRows([]);
      setParseError('');
      setImporting(false);
      setRunResults(null);
      setLoadingNames(false);
    }
  }, [open]);

  const validCount = rows.filter((r) => r.ok).length;
  const invalidCount = rows.length - validCount;

  const onFileChange = async (file: File | null) => {
    setParseError('');
    setRows([]);
    setRunResults(null);
    if (!file) {
      setFileName('');
      return;
    }
    setFileName(file.name);
    setLoadingNames(true);
    try {
      const text = await file.text();
      const raw = parseClubImportFile(file.name, text);
      const names = await clubApi.listClubNames();
      const validated = validateClubImportRows(raw, new Set(names));
      setRows(validated);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingNames(false);
    }
  };

  const onConfirmImport = async () => {
    const valid = rows.filter((r) => r.ok && r.value);
    if (valid.length === 0) return;
    setImporting(true);
    const results: ImportRunResult[] = [];
    for (const row of valid) {
      const value = row.value!;
      try {
        await clubApi.createClub({
          name: value.name,
          description: value.description,
          type: value.type,
          faculty: value.faculty,
          facebookUrl: value.facebookUrl,
        });
        results.push({ name: value.name, ok: true, message: 'OK' });
      } catch (err) {
        results.push({
          name: value.name,
          ok: false,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
    setRunResults(results);
    setImporting(false);
    onImported();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import câu lạc bộ</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Chọn file CSV hoặc JSON theo mẫu. Ảnh gắn sau bằng nút Sửa. Dòng trùng tên sẽ bị bỏ qua.
          </p>

          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
          />

          {fileName ? <p className="text-sm text-gray-500">File: {fileName}</p> : null}
          {loadingNames ? <p className="text-sm text-gray-500">Đang kiểm tra tên CLB...</p> : null}
          {parseError ? <p className="text-sm text-red-600">{parseError}</p> : null}

          {rows.length > 0 ? (
            <>
              <p className="text-sm text-gray-700">
                Hợp lệ: <span className="font-semibold text-green-700">{validCount}</span>
                {' · '}
                Lỗi: <span className="font-semibold text-red-600">{invalidCount}</span>
              </p>
              <div className="overflow-x-auto border border-gray-200 rounded-lg max-h-72 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Tên</TableHead>
                      <TableHead>Mặt sau</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.index} className={r.ok ? '' : 'bg-red-50'}>
                        <TableCell>{r.index + 1}</TableCell>
                        <TableCell className="font-medium">{r.raw.name || '—'}</TableCell>
                        <TableCell className="max-w-xs truncate text-gray-600">
                          {r.raw.description || '—'}
                        </TableCell>
                        <TableCell>{r.raw.type || 'STUDENT'}</TableCell>
                        <TableCell className={r.ok ? 'text-green-700' : 'text-red-600'}>
                          {r.ok ? 'OK' : r.errors.join('; ')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          ) : null}

          {runResults ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm space-y-1">
              <p className="font-medium text-gray-900">
                Kết quả: {runResults.filter((r) => r.ok).length}/{runResults.length} thành công
              </p>
              {runResults
                .filter((r) => !r.ok)
                .map((r) => (
                  <p key={r.name} className="text-red-600">
                    {r.name}: {r.message}
                  </p>
                ))}
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={importing}>
            Đóng
          </Button>
          <Button
            onClick={onConfirmImport}
            disabled={importing || validCount === 0 || !!runResults}
          >
            {importing ? 'Đang import...' : `Import ${validCount} CLB`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Typecheck dialog**

Run from `frontend/`:

```bash
npx tsc -b --pretty false
```

Expected: no errors for `ClubImportDialog.tsx`. If `DialogContent` does not accept `className`, match whatever prop pattern `ClubFormDialog` uses (inspect `frontend/src/components/ui/Dialog.tsx` and adjust).

---

### Task 5: Wire admin Clubs page

**Files:**
- Modify: `frontend/src/pages/admin/Clubs/index.tsx`

**Interfaces:**
- Consumes: `ClubImportDialog`
- Produces: “Tải mẫu” links + “Import” button opening the dialog

- [ ] **Step 1: Import dialog + state**

At top of `frontend/src/pages/admin/Clubs/index.tsx`, add:

```tsx
import ClubImportDialog from '../../../components/forms/ClubImportDialog';
```

Inside `ClubsPage`, add:

```tsx
const [isImportOpen, setIsImportOpen] = useState(false);
```

- [ ] **Step 2: Add header actions**

Replace the single “Thêm câu lạc bộ” button block with:

```tsx
<div className="flex flex-wrap gap-2 items-center">
  <div className="relative group">
    <Button variant="outline" type="button">
      Tải mẫu
    </Button>
    <div className="absolute right-0 mt-1 hidden group-hover:block group-focus-within:block z-20 min-w-[10rem] rounded-md border border-gray-200 bg-white shadow-sm py-1">
      <a
        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
        href="/templates/clubs-import-template.csv"
        download
      >
        CSV
      </a>
      <a
        className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
        href="/templates/clubs-import-template.json"
        download
      >
        JSON
      </a>
    </div>
  </div>
  <Button variant="outline" type="button" onClick={() => setIsImportOpen(true)}>
    Import
  </Button>
  <Button
    onClick={() => {
      setSelectedClub(null);
      setIsDialogOpen(true);
    }}
  >
    Thêm câu lạc bộ
  </Button>
</div>
```

If hover dropdown feels flaky on touch, switch to two plain outline links labeled “Mẫu CSV” / “Mẫu JSON” instead of a hover menu (prefer links if simpler).

- [ ] **Step 3: Mount `ClubImportDialog`**

Next to `ClubFormDialog`, add:

```tsx
<ClubImportDialog
  open={isImportOpen}
  onOpenChange={setIsImportOpen}
  onImported={() => {
    refetch();
  }}
/>
```

- [ ] **Step 4: Build**

Run from `frontend/`:

```bash
npm run build
```

Expected: build succeeds.

---

### Task 6: Manual verification checklist

- [ ] **Step 1: Templates**
  - Open `/admin/clubs` as admin
  - Download CSV and JSON samples — files open with expected columns/fields

- [ ] **Step 2: Happy path**
  - Edit sample JSON: change names to ones not in DB
  - Import → preview shows all OK → confirm → clubs appear in table
  - Homepage card back shows imported `description`

- [ ] **Step 3: Duplicates**
  - Re-import same file → all rows marked “Trùng name với CLB đã có” → Import button disabled / 0 valid
  - File with two identical names → second row “Trùng name trong file”

- [ ] **Step 4: Invalid file**
  - Upload non-array JSON / CSV missing `name` header → parse error, no create

- [ ] **Step 5: Images still manual**
  - Open Sửa on an imported club → upload image works as before

---

## Spec coverage (self-review)

| Spec requirement | Task |
|------------------|------|
| CSV + JSON templates under `public/templates` | Task 1 |
| Schema: name, description, type, faculty, facebookUrl | Tasks 1–2 |
| No image in import | Tasks 2, 4 (no image field) |
| Duplicate name = error row | Task 2 validate + Task 4 preview |
| Load all existing names (not paginated page) | Task 3 `listClubNames` |
| Dialog on `/admin/clubs` with preview + confirm | Tasks 4–5 |
| Create via existing `createClub`; continue on API failure | Task 4 loop |
| Tải mẫu + Import buttons | Task 5 |
| Manual image later via Sửa | Task 6 checklist |

No placeholders remaining. Types `ClubImportRaw` / `ClubImportValidRow` / `ClubImportRowResult` are consistent across Tasks 2 and 4.
