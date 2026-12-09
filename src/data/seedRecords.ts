import type { AuditRecord, ItemEvaluation } from '../types/audit';
import { CHECKLIST_ROWS } from './checklistSchema';
import { jalaliStringToISO } from '../utils/jalali';

function buildEvaluations(defectIds: string[]): Record<string, ItemEvaluation> {
  const map: Record<string, ItemEvaluation> = {};
  for (const row of CHECKLIST_ROWS) {
    for (const item of row.items) {
      map[item.id] = defectIds.includes(item.id) ? 'defect' : 'complete';
    }
  }
  return map;
}

function makeSeed(
  id: string,
  patientName: string,
  serialNumber: string,
  jalaliDate: string,
  ward: string,
  physicianId: string,
  physicianName: string,
  defectIds: string[]
): AuditRecord {
  const iso = jalaliStringToISO(jalaliDate) ?? '2026-12-01';
  return {
    id,
    patientName,
    serialNumber,
    dischargeDateJalali: jalaliDate,
    dischargeDateISO: iso,
    ward,
    physicianId,
    physicianName,
    evaluations: buildEvaluations(defectIds),
    createdAt: `${iso}T09:00:00.000Z`,
    updatedAt: `${iso}T11:30:00.000Z`,
    deletedAt: null,
  };
}

export const INITIAL_SEED_RECORDS: AuditRecord[] = [
  makeSeed(
    'seed-101',
    'زهرا اکبری',
    '4058821',
    '1405/09/15',
    'آی‌سی‌یو',
    'doc-5',
    'دکتر بهرام شریفی',
    ['r5-i3', 'r11-i2', 'r12-i2']
  ),
  makeSeed(
    'seed-102',
    'حسین مرادی',
    '4058740',
    '1405/09/10',
    'سی‌سی‌یو',
    'doc-4',
    'دکتر سارا احمدی',
    ['r5-i1', 'r14-i2']
  ),
  makeSeed(
    'seed-103',
    'فاطمه شجاعی',
    '4058612',
    '1405/09/03',
    'زایشگاه',
    'doc-2',
    'دکتر مریم کریمی',
    ['r7-i2']
  ),
  makeSeed(
    'seed-104',
    'محمدجواد قاسمی',
    '4058419',
    '1405/08/24',
    'بخش ۱',
    'doc-3',
    'دکتر محمدحسین کاظمی',
    ['r9-i3', 'r10-i2', 'r11-i1']
  ),
  makeSeed(
    'seed-105',
    'معصومه رحمانی',
    '4058305',
    '1405/08/14',
    'ای‌سی‌یو قلب',
    'doc-4',
    'دکتر سارا احمدی',
    []
  ),
  makeSeed(
    'seed-106',
    'امیرحسین پناهی',
    '4058092',
    '1405/07/22',
    'اورژانس',
    'doc-7',
    'دکتر امیرعباس موسوی',
    ['r1-i2', 'r3-i2', 'r15-i1']
  ),
  makeSeed(
    'seed-107',
    'کیانوش طاهری',
    '4057914',
    '1405/07/09',
    'اطفال',
    'doc-6',
    'دکتر نسرین حسینی',
    ['r5-i3', 'r11-i3']
  ),
  makeSeed(
    'seed-108',
    'مهسا سلیمانی',
    '4057630',
    '1405/06/18',
    'پست سی‌سی‌یو ستاره دار',
    'doc-1',
    'دکتر علیرضا رضایی',
    ['r4-i2']
  ),
];
