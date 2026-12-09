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
  return key.trim().replace(/^\uFEFF/, '').toLowerCase();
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
  return data
    .filter((item) => {
      if (!item || typeof item !== 'object') return false;
      const o = item as Record<string, unknown>;
      // Cho phép object hướng dẫn (_ghi_chu) ở đầu file — bỏ qua khi import
      if ('_ghi_chu' in o && o.name == null) return false;
      return true;
    })
    .map((item) => {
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
  const table = parseCsv(text).filter((row) => {
    const first = (row[0] ?? '').trim();
    return first !== '' && !first.startsWith('#');
  });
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
  throw new Error('Chỉ hỗ trợ file .xlsx, .csv hoặc .json');
}

export async function parseClubImportUpload(file: File): Promise<ClubImportRaw[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const { parseClubImportXlsx } = await import('./clubImportExcel');
    return parseClubImportXlsx(await file.arrayBuffer());
  }
  return parseClubImportFile(file.name, await file.text());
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
