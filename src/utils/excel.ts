import * as XLSX from 'xlsx';
import { CHECKLIST_ROWS } from '../data/checklistSchema';
import type { AuditRecord, Physician } from '../types/audit';
import { computeRecordSummary } from './analytics';

export interface ParsedExcelResult {
  headers: string[];
  rows: string[][];
  suggestedNameColIndex: number;
  suggestedSpecialtyColIndex: number;
  suggestedCodeColIndex: number;
}

export async function parsePhysiciansSpreadsheet(
  file: File
): Promise<ParsedExcelResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('فایل اکسل فاقد کاربرگ معتبر است.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
  });

  const cleanRows = rawMatrix
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((cell) => cell.length > 0));

  if (cleanRows.length === 0) {
    throw new Error('فایل اکسل خالی است.');
  }

  const headers = cleanRows[0];
  const dataRows = cleanRows.slice(1);

  const findCol = (keywords: string[]) =>
    headers.findIndex((h) => {
      const lower = h.toLowerCase();
      return keywords.some((kw) => lower.includes(kw));
    });

  const nameIdx = findCol(['نام', 'پزشک', 'دکتر', 'name', 'doctor', 'physician']);
  const specIdx = findCol(['تخصص', 'رشته', 'specialty']);
  const codeIdx = findCol(['نظام', 'کد', 'code']);

  return {
    headers,
    rows: dataRows.length > 0 ? dataRows : cleanRows,
    suggestedNameColIndex: nameIdx >= 0 ? nameIdx : 0,
    suggestedSpecialtyColIndex: specIdx,
    suggestedCodeColIndex: codeIdx,
  };
}

export function buildPhysiciansFromExcelRows(
  rows: string[][],
  nameColIdx: number,
  specialtyColIdx: number,
  codeColIdx: number
): Physician[] {
  const now = new Date().toISOString();
  const result: Physician[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const name = (row[nameColIdx] ?? '').trim();
    if (!name) continue;
    const specialty = specialtyColIdx >= 0 ? (row[specialtyColIdx] ?? '').trim() : '';
    const medicalCode = codeColIdx >= 0 ? (row[codeColIdx] ?? '').trim() : '';
    result.push({
      id: `doc-xlsx-${Date.now()}-${i}`,
      name,
      specialty: specialty || undefined,
      medicalCode: medicalCode || undefined,
      updatedAt: now,
    });
  }
  return result;
}

export function downloadPhysicianTemplateExcel(): void {
  const wb = XLSX.utils.book_new();
  const data = [
    ['نام و نام خانوادگی پزشک', 'تخصص', 'کد نظام پزشکی'],
    ['دکتر علی محمدی', 'جراحی عمومی', '45120'],
    ['دکتر زهرا پناهی', 'داخلی', '58391'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'پزشکان');
  XLSX.writeFile(wb, 'sample-physicians-template.xlsx');
}

export function exportAuditsToExcel(records: AuditRecord[]): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = records
    .filter((r) => !r.deletedAt)
    .map((r) => {
      const s = computeRecordSummary(r);
      const base: Record<string, string | number> = {
        'نام بیمار': r.patientName,
        'شماره سریال': r.serialNumber,
        'تاریخ ترخیص': r.dischargeDateJalali,
        'بخش بستری': r.ward,
        'پزشک معالج': r.physicianName,
        'تعداد نواقص آیتمی': s.defectItemsCount,
        'درصد نقص آیتمی': Number(s.itemDefectPercent.toFixed(1)),
        'تعداد بخش‌های دارای نقص': s.defectiveRowsCount,
        'درصد بخش‌های دارای نقص': Number(s.rowDefectPercent.toFixed(1)),
      };
      for (const row of CHECKLIST_ROWS) {
        const rowDefects = row.items.filter(
          (item) => r.evaluations[item.id] === 'defect'
        ).length;
        base[row.title] =
          rowDefects > 0 ? `دارای نقص (${rowDefects})` : 'کامل';
      }
      return base;
    });

  const ws = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, ws, 'گزارش پرونده‌ها');
  XLSX.writeFile(wb, `hospital-audits-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
