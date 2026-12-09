import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDateRangeBounds,
  gregorianToJalali,
  isoToJalaliString,
  jalaliStringToISO,
  parseJalaliString,
} from './jalali';
import {
  computeAnalyticsReport,
  computeRecordSummary,
  normalizeSearchText,
} from './analytics';
import { buildPhysicianOptions, buildWardOptions } from './comboboxOptions';
import { mergePhysicians, mergeRecords } from './sync';
import { INITIAL_SEED_RECORDS } from '../data/seedRecords';
import { CHECKLIST_ROWS, WARDS } from '../data/checklistSchema';

test('schema includes all 14 wards, 15 color-coded sections, and serial numbers on seed records', () => {
  assert.equal(WARDS.length, 14);
  assert.equal(CHECKLIST_ROWS.length, 15);
  assert.ok(WARDS.includes('پست سی‌سی‌یو ستاره دار'));
  assert.ok(WARDS.includes('ای‌سی‌یو قلب'));
  assert.ok(CHECKLIST_ROWS.every((row) => row.sheetColor.hex.startsWith('#')));
  assert.ok(INITIAL_SEED_RECORDS.every((r) => r.serialNumber.length > 0));
});

test('Jalali to Gregorian and back round-trip accurately', () => {
  const iso = jalaliStringToISO('1405/09/18');
  assert.equal(iso, '2026-12-09');
  assert.equal(isoToJalaliString('2026-12-09'), '1405/09/18');

  const parsed = parseJalaliString('۱۴۰۵/۰۹/۱۸');
  assert.deepEqual(parsed, { jy: 1405, jm: 9, jd: 18 });

  const nowruz = gregorianToJalali(2026, 3, 21);
  assert.deepEqual(nowruz, { jy: 1405, jm: 1, jd: 1 });
});

test('date range presets calculate exact Jalali month lookbacks', () => {
  const oneMonth = getDateRangeBounds('1m', '2026-12-09');
  assert.equal(oneMonth.endISO, '2026-12-09');
  assert.equal(isoToJalaliString(oneMonth.startISO!), '1405/08/18');

  const threeMonths = getDateRangeBounds('3m', '2026-12-09');
  assert.equal(isoToJalaliString(threeMonths.startISO!), '1405/06/18');
});

test('record summary counts item defects and row defects accurately', () => {
  const rec = INITIAL_SEED_RECORDS[0]; // 3 defects in 3 separate rows
  const summary = computeRecordSummary(rec);
  assert.equal(summary.totalItemsEvaluated, 33);
  assert.equal(summary.defectItemsCount, 3);
  assert.equal(summary.totalRowsEvaluated, 15);
  assert.equal(summary.defectiveRowsCount, 3);
  assert.equal(Math.round(summary.rowDefectPercent), 20);
});

test('analytics report computes Pareto, severity distribution, descriptive stats, and top items', () => {
  const reportAll = computeAnalyticsReport(INITIAL_SEED_RECORDS, {
    mode: 'ward',
    selectedWard: 'ALL',
    selectedPhysician: 'ALL',
  });
  assert.equal(reportAll.totalRecords, INITIAL_SEED_RECORDS.length);
  assert.equal(reportAll.zeroDefectRecordsCount, 1); // seed-105 has 0 defects
  assert.ok(reportAll.meanDefectsPerRecord > 0);
  assert.ok(reportAll.maxDefectsPerRecord === 3);
  assert.equal(
    reportAll.severityDistribution.reduce((sum, b) => sum + b.count, 0),
    INITIAL_SEED_RECORDS.length
  );
  assert.ok(reportAll.topDefectiveItems.length > 0);
  assert.equal(reportAll.rowErrorBreakdown[0].rowNumber, 5);
  const lastRow =
    reportAll.rowErrorBreakdown[reportAll.rowErrorBreakdown.length - 1];
  assert.ok(lastRow.paretoCumulativePercent <= 100.01);

  const reportICU = computeAnalyticsReport(INITIAL_SEED_RECORDS, {
    mode: 'ward',
    selectedWard: 'آی‌سی‌یو',
    selectedPhysician: 'ALL',
  });
  assert.equal(reportICU.totalRecords, 1);
  assert.equal(reportICU.totalDefectItems, 3);
});

test('mergeRecords prefers newer updatedAt and preserves unique records', () => {
  const local = [INITIAL_SEED_RECORDS[0]];
  const updatedFirst = {
    ...INITIAL_SEED_RECORDS[0],
    patientName: 'زهرا اکبری (ویرایش‌شده)',
    updatedAt: '2026-12-10T10:00:00.000Z',
  };
  const merged = mergeRecords(local, [updatedFirst, INITIAL_SEED_RECORDS[1]]);
  assert.equal(merged.length, 2);
  const found = merged.find((r) => r.id === INITIAL_SEED_RECORDS[0].id);
  assert.equal(found?.patientName, 'زهرا اکبری (ویرایش‌شده)');

  const mergedDocs = mergePhysicians(
    [{ id: '1', name: 'دکتر الف', updatedAt: '2026-01-01T00:00:00Z' }],
    [{ id: '2', name: 'دکتر  الف', specialty: 'داخلی', updatedAt: '2026-02-01T00:00:00Z' }]
  );
  assert.equal(mergedDocs.length, 1);
  assert.equal(mergedDocs[0].specialty, 'داخلی');
});

test('combobox option builders format specialty and medical code for search across all tabs', () => {
  const wards = buildWardOptions();
  assert.equal(wards.length, WARDS.length);

  const opts = buildPhysicianOptions(
    [
      {
        id: 'd1',
        name: 'دکتر احمدی',
        specialty: 'قلب',
        medicalCode: '98765',
        updatedAt: '2026-12-09T00:00:00Z',
      },
    ],
    INITIAL_SEED_RECORDS
  );
  const first = opts.find((o) => o.value === 'دکتر احمدی');
  assert.ok(first?.sublabel?.includes('۹۸۷۶۵'));
  assert.ok(
    normalizeSearchText(`${first?.label} ${first?.sublabel}`).includes('98765')
  );
  assert.ok(opts.some((o) => o.value === INITIAL_SEED_RECORDS[0].physicianName));
});

test('serial number normalization and Persian digit display match across ASCII and Persian numerals', async () => {
  const { normalizeDigits, toPersianDigits } = await import('./jalali');
  assert.equal(toPersianDigits('4058821'), '۴۰۵۸۸۲۱');
  assert.equal(normalizeDigits('۴۰۵۸۸۲۱'), '4058821');
  assert.equal(
    normalizeDigits(INITIAL_SEED_RECORDS[0].serialNumber),
    normalizeDigits(toPersianDigits(INITIAL_SEED_RECORDS[0].serialNumber))
  );
});

