import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../ui/Dialog';
import Button from '../ui/Button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/Table';
import { clubApi } from '../../lib/api/clubs';
import {
  parseClubImportUpload,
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

  const validCount = rows.filter((row) => row.ok).length;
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
      const raw = await parseClubImportUpload(file);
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
    const valid = rows.filter((row) => row.ok && row.value);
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (importing && !next) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import câu lạc bộ</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1 text-sm text-gray-600">
            <p>
              Nên dùng <span className="font-medium text-gray-800">Mẫu Excel</span> (có màu + chú
              thích). Cũng nhận CSV/JSON. Ảnh gắn sau bằng nút Sửa. Dòng trùng tên bị đánh dấu lỗi.
            </p>
            <p>
              <span className="font-medium text-gray-800">type:</span>{' '}
              <code className="rounded bg-gray-100 px-1">STUDENT</code> = CLB Hội SV / Đoàn trường ·{' '}
              <code className="rounded bg-gray-100 px-1">FACULTY</code> = CLB khoa/viện (điền{' '}
              <code className="rounded bg-gray-100 px-1">faculty</code>).
            </p>
          </div>

          <input
            type="file"
            accept=".xlsx,.xls,.csv,.json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,application/json"
            disabled={importing}
            onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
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
              <div className="max-h-72 overflow-x-auto overflow-y-auto rounded-lg border border-gray-200">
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
                    {rows.map((row) => (
                      <TableRow key={row.index} className={row.ok ? '' : 'bg-red-50'}>
                        <TableCell>{row.index + 1}</TableCell>
                        <TableCell className="font-medium">{row.raw.name || '—'}</TableCell>
                        <TableCell className="max-w-xs truncate text-gray-600">
                          {row.raw.description || '—'}
                        </TableCell>
                        <TableCell>{row.raw.type || 'STUDENT'}</TableCell>
                        <TableCell className={row.ok ? 'text-green-700' : 'text-red-600'}>
                          {row.ok ? 'OK' : row.errors.join('; ')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          ) : null}

          {runResults ? (
            <div className="space-y-1 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <p className="font-medium text-gray-900">
                Kết quả: {runResults.filter((result) => result.ok).length}/{runResults.length} thành công
              </p>
              {runResults
                .filter((result) => !result.ok)
                .map((result) => (
                  <p key={result.name} className="text-red-600">
                    {result.name}: {result.message}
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
