import ExcelJS from 'exceljs';
import type { ClubImportRaw } from './clubImport';

const HEADERS = ['name', 'description', 'type', 'faculty', 'facebookUrl'] as const;

const SAMPLE_ROWS: ClubImportRaw[] = [
  {
    name: 'Câu Lạc bộ Văn nghệ',
    description:
      'Người liên hệ: Nguyễn Thị Quỳnh Như, Nguyễn Gia Huy. Trực thuộc Hội Sinh viên trường Đại học Thủ Dầu Một.',
    type: 'STUDENT',
  },
  {
    name: 'CLB IT',
    description:
      'Người liên hệ: Khương Hồng Thanh. Trực thuộc Đoàn Hội Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số.',
    type: 'FACULTY',
    faculty: 'Viện Đào tạo Công nghệ Thông tin, Chuyển đổi số',
  },
];

function styleHeader(cell: ExcelJS.Cell) {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1D4ED8' },
  };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = {
    top: { style: 'thin', color: { argb: 'FF93C5FD' } },
    left: { style: 'thin', color: { argb: 'FF93C5FD' } },
    bottom: { style: 'thin', color: { argb: 'FF93C5FD' } },
    right: { style: 'thin', color: { argb: 'FF93C5FD' } },
  };
}

function styleDataCell(cell: ExcelJS.Cell, alt: boolean) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: alt ? 'FFEFF6FF' : 'FFFFFFFF' },
  };
  cell.alignment = { vertical: 'middle', wrapText: true };
  cell.border = {
    top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
    right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
  };
}

/** Tạo file Excel mẫu (màu + độ rộng cột + sheet hướng dẫn). */
export async function buildClubImportTemplateXlsx(): Promise<Blob> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Student Club Management';
  wb.created = new Date();

  const data = wb.addWorksheet('Du lieu', {
    views: [{ state: 'frozen', ySplit: 3 }],
  });

  data.mergeCells('A1:E1');
  const title = data.getCell('A1');
  title.value = 'MẪU IMPORT CÂU LẠC BỘ — chỉ điền từ hàng 4 trở xuống (hàng 1–3 là hướng dẫn)';
  title.font = { bold: true, size: 13, color: { argb: 'FF0F172A' } };
  title.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFFEF3C7' },
  };
  title.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  data.getRow(1).height = 28;

  data.mergeCells('A2:E2');
  const tip = data.getCell('A2');
  tip.value =
    'type: STUDENT = CLB Hội Sinh viên / Đoàn trường  ·  FACULTY = CLB khoa/viện (điền thêm cột faculty). Ảnh logo gắn sau bằng nút Sửa trên trang admin.';
  tip.font = { size: 10, color: { argb: 'FF1E3A8A' } };
  tip.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFDBEAFE' },
  };
  tip.alignment = { vertical: 'middle', wrapText: true };
  data.getRow(2).height = 36;

  const headerRow = data.getRow(3);
  headerRow.height = 24;
  HEADERS.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    styleHeader(cell);
  });

  SAMPLE_ROWS.forEach((row, idx) => {
    const excelRow = data.getRow(4 + idx);
    excelRow.height = 48;
    const values = [
      row.name ?? '',
      row.description ?? '',
      row.type ?? 'STUDENT',
      row.faculty ?? '',
      row.facebookUrl ?? '',
    ];
    values.forEach((v, i) => {
      const cell = excelRow.getCell(i + 1);
      cell.value = v;
      styleDataCell(cell, idx % 2 === 1);
    });
  });

  // Empty styled rows for user to fill
  for (let r = 0; r < 8; r++) {
    const excelRow = data.getRow(6 + r);
    excelRow.height = 28;
    for (let c = 1; c <= 5; c++) {
      styleDataCell(excelRow.getCell(c), r % 2 === 1);
    }
  }

  data.getColumn(1).width = 28;
  data.getColumn(2).width = 72;
  data.getColumn(3).width = 14;
  data.getColumn(4).width = 40;
  data.getColumn(5).width = 36;
  const guide = wb.addWorksheet('Huong dan');
  guide.getColumn(1).width = 22;
  guide.getColumn(2).width = 78;

  const guideTitle = guide.getCell('A1');
  guide.mergeCells('A1:B1');
  guideTitle.value = 'Hướng dẫn các cột';
  guideTitle.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
  guideTitle.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF1D4ED8' },
  };
  guide.getRow(1).height = 26;

  const guideRows: [string, string, string][] = [
    ['name', 'Tên CLB (bắt buộc)', 'FFDCFCE7'],
    [
      'description',
      'Thông tin mặt sau thẻ: Người liên hệ + Trực thuộc (bắt buộc)',
      'FFDCFCE7',
    ],
    [
      'type',
      'STUDENT = CLB Hội SV / Đoàn trường · FACULTY = CLB khoa/viện (mặc định STUDENT)',
      'FFFEF9C3',
    ],
    ['faculty', 'Tên khoa/viện — điền khi type = FACULTY', 'FFFEF9C3'],
    ['facebookUrl', 'Link Facebook CLB (tuỳ chọn)', 'FFF3F4F6'],
    ['Ảnh', 'Không import trong file — gắn sau bằng nút Sửa', 'FFF3F4F6'],
  ];

  guideRows.forEach(([field, meaning, color], i) => {
    const row = guide.getRow(i + 3);
    row.height = 22;
    const a = row.getCell(1);
    const b = row.getCell(2);
    a.value = field;
    b.value = meaning;
    a.font = { bold: true };
    [a, b].forEach((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      cell.alignment = { vertical: 'middle', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
    });
  });

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function downloadClubImportTemplateXlsx(): Promise<void> {
  const blob = await buildClubImportTemplateXlsx();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'clubs-import-template.xlsx';
  a.click();
  URL.revokeObjectURL(url);
}

function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim();
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && 'text' in value && typeof value.text === 'string') {
    return value.text.trim();
  }
  if (typeof value === 'object' && 'result' in value && value.result != null) {
    return String(value.result).trim();
  }
  return String(value).trim();
}

/** Đọc sheet đầu / sheet "Du lieu" — tìm hàng header có name + description. */
export async function parseClubImportXlsx(buffer: ArrayBuffer): Promise<ClubImportRaw[]> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);

  const sheet =
    wb.getWorksheet('Du lieu') ??
    wb.getWorksheet('Dữ liệu') ??
    wb.worksheets.find((s) => s.name.toLowerCase() !== 'huong dan' && s.name.toLowerCase() !== 'hướng dẫn') ??
    wb.worksheets[0];

  if (!sheet) throw new Error('File Excel không có sheet dữ liệu');

  let headerRowNum = -1;
  let headers: string[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (headerRowNum !== -1) return;
    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      values[colNumber - 1] = cellText(cell.value).toLowerCase();
    });
    if (values.includes('name') && values.includes('description')) {
      headerRowNum = rowNumber;
      headers = values.map((h) => h.trim());
    }
  });

  if (headerRowNum === -1) {
    throw new Error('Excel thiếu hàng header có cột name và description');
  }

  const rows: ClubImportRaw[] = [];
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRowNum) return;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (!h) return;
      obj[h] = cellText(row.getCell(idx + 1).value);
    });
    const name = obj.name || undefined;
    const description = obj.description || undefined;
    const type = obj.type || undefined;
    const faculty = obj.faculty || undefined;
    const facebookUrl = obj.facebookurl || obj.facebookUrl || undefined;
    if (!name && !description && !type && !faculty && !facebookUrl) return;
    rows.push({ name, description, type, faculty, facebookUrl });
  });

  if (rows.length === 0) {
    throw new Error('Excel không có dòng dữ liệu CLB');
  }
  return rows;
}
