import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Search,
} from 'lucide-react';
import { WARDS } from '../data/checklistSchema';
import type {
  AnalyticsGroupMode,
  AuditRecord,
  DateRangePreset,
  Physician,
} from '../types/audit';
import {
  computeAnalyticsReport,
  normalizeSearchText,
} from '../utils/analytics';
import { exportAuditsToExcel } from '../utils/excel';
import {
  getDateRangeBounds,
  getTodayISO,
  getTodayJalali,
  isoToJalaliString,
  toPersianDigits,
} from '../utils/jalali';
import { JalaliDatePicker } from './JalaliDatePicker';
import { SearchableCombobox } from './SearchableCombobox';

interface AnalyticsViewProps {
  records: AuditRecord[];
  physicians: Physician[];
}

const PRESET_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: '1m', label: 'ماه قبل' },
  { value: '3m', label: '۳ ماه قبل' },
  { value: '6m', label: '۶ ماه قبل' },
  { value: '12m', label: '۱۲ ماه قبل' },
  { value: 'all', label: 'کل بازه' },
  { value: 'custom', label: 'بازه انتخابی' },
];

function formatPercent(val: number): string {
  return `${toPersianDigits(val.toFixed(1))}٪`;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  records,
  physicians,
}) => {
  const [mode, setMode] = useState<AnalyticsGroupMode>('ward');
  const [selectedWard, setSelectedWard] = useState<string>('ALL');
  const [selectedPhysician, setSelectedPhysician] = useState<string>('ALL');
  const [preset, setPreset] = useState<DateRangePreset>('12m');
  const [customStartJalali, setCustomStartJalali] = useState<string>('1405/01/01');
  const [customEndJalali, setCustomEndJalali] = useState<string>(getTodayJalali());
  const [physicianTableQuery, setPhysicianTableQuery] = useState('');

  const wardOptions = useMemo(
    () => WARDS.map((w) => ({ value: w, label: w })),
    []
  );

  const physicianOptions = useMemo(() => {
    const names = new Set<string>();
    physicians.forEach((p) => names.add(p.name));
    records.filter((r) => !r.deletedAt).forEach((r) => names.add(r.physicianName));
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b, 'fa'))
      .map((name) => ({ value: name, label: name }));
  }, [physicians, records]);

  const dateBounds = useMemo(
    () =>
      getDateRangeBounds(
        preset,
        getTodayISO(),
        customStartJalali,
        customEndJalali
      ),
    [preset, customStartJalali, customEndJalali]
  );

  const report = useMemo(
    () =>
      computeAnalyticsReport(records, {
        mode,
        selectedWard,
        selectedPhysician,
        startISO: dateBounds.startISO,
        endISO: dateBounds.endISO,
      }),
    [records, mode, selectedWard, selectedPhysician, dateBounds]
  );

  const maxMonthlyCount = useMemo(
    () => Math.max(1, ...report.monthlyCounts.map((m) => m.recordCount)),
    [report.monthlyCounts]
  );

  const filteredPhysicianTable = useMemo(() => {
    const q = normalizeSearchText(physicianTableQuery);
    if (!q) return report.physicianBreakdown;
    return report.physicianBreakdown.filter((p) =>
      normalizeSearchText(p.physicianName).includes(q)
    );
  }, [report.physicianBreakdown, physicianTableQuery]);

  const activeScopeSummary = useMemo(() => {
    const parts: string[] = [];
    if (mode === 'ward') {
      parts.push(selectedWard === 'ALL' ? 'همه بخش‌ها' : `بخش: ${selectedWard}`);
    } else {
      parts.push(
        selectedPhysician === 'ALL'
          ? 'همه پزشکان'
          : `پزشک: ${selectedPhysician}`
      );
    }
    const presetLabel =
      PRESET_OPTIONS.find((p) => p.value === preset)?.label ?? '';
    if (preset === 'custom') {
      parts.push(
        `بازه ${toPersianDigits(customStartJalali)} تا ${toPersianDigits(
          customEndJalali
        )}`
      );
    } else if (preset !== 'all' && dateBounds.startISO && dateBounds.endISO) {
      parts.push(
        `${presetLabel} (${toPersianDigits(
          isoToJalaliString(dateBounds.startISO)
        )} تا ${toPersianDigits(isoToJalaliString(dateBounds.endISO))})`
      );
    } else {
      parts.push(presetLabel);
    }
    return parts.join(' · ');
  }, [
    mode,
    selectedWard,
    selectedPhysician,
    preset,
    customStartJalali,
    customEndJalali,
    dateBounds,
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            گزارش تحلیلی و آماری ارزیابی کمی پرونده‌ها
          </h1>
          <p className="mt-1 text-sm text-slate-600">{activeScopeSummary}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportAuditsToExcel(records)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            خروجی اکسل (XLSX)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            چاپ گزارش
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <section
        aria-label="فیلترهای گزارش تحلیلی"
        className="no-print relative z-20 space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Reporting Mode: Ward vs Physician */}
          <div className="lg:col-span-5">
            <span className="mb-1.5 block text-sm font-medium text-slate-800">
              مبنای گزارش‌گیری
            </span>
            <div className="flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('ward')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'ward'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                انتخاب بخش
              </button>
              <button
                type="button"
                onClick={() => setMode('physician')}
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === 'physician'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                انتخاب پزشک
              </button>
            </div>
          </div>

          {/* Entity Searchable Combobox */}
          <div className="lg:col-span-7">
            {mode === 'ward' ? (
              <SearchableCombobox
                id="analytics-ward-select"
                label="انتخاب بخش بستری"
                placeholder="همه بخش‌ها"
                searchPlaceholder="جستجوی نام بخش..."
                value={selectedWard}
                options={wardOptions}
                allowAllOption={{ value: 'ALL', label: 'همه بخش‌های بیمارستان' }}
                onChange={(val) => setSelectedWard(val || 'ALL')}
              />
            ) : (
              <SearchableCombobox
                id="analytics-physician-select"
                label="انتخاب پزشک معالج"
                placeholder="همه پزشکان"
                searchPlaceholder="جستجوی نام پزشک..."
                value={selectedPhysician}
                options={physicianOptions}
                allowAllOption={{ value: 'ALL', label: 'همه پزشکان بیمارستان' }}
                onChange={(val) => setSelectedPhysician(val || 'ALL')}
              />
            )}
          </div>
        </div>

        {/* Time Range Selector */}
        <div className="border-t border-slate-100 pt-4">
          <span className="mb-2 block text-sm font-medium text-slate-800">
            تعریف بازه زمانی
          </span>
          <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1 sm:inline-flex">
            {PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPreset(opt.value)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  preset === opt.value
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:max-w-xl">
              <JalaliDatePicker
                id="analytics-custom-start"
                label="از تاریخ (شمسی)"
                value={customStartJalali}
                onChange={setCustomStartJalali}
              />
              <JalaliDatePicker
                id="analytics-custom-end"
                label="تا تاریخ (شمسی)"
                value={customEndJalali}
                onChange={setCustomEndJalali}
              />
            </div>
          )}
        </div>
      </section>

      {/* KPI Summary Grid — Counts + Percentages + Descriptive Stats */}
      <section
        aria-label="شاخص‌های کلیدی ارزیابی"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            تعداد کل پرونده‌های ارزیابی‌شده
          </div>
          <div className="tabular-nums mt-2 text-3xl font-bold text-slate-900">
            {toPersianDigits(report.totalRecords)}{' '}
            <span className="text-sm font-medium text-slate-500">پرونده</span>
          </div>
          <div className="tabular-nums mt-1.5 text-xs font-medium text-emerald-700">
            کاملاً بی‌نقص: {toPersianDigits(report.zeroDefectRecordsCount)} پرونده (
            {formatPercent(report.zeroDefectRecordsPercent)})
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            تعداد و درصد کل نواقص (آیتمی)
          </div>
          <div className="tabular-nums mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-red-700">
              {formatPercent(report.overallItemDefectPercent)}
            </span>
            <span className="text-sm font-semibold text-slate-700">
              ({toPersianDigits(report.totalDefectItems)} مورد)
            </span>
          </div>
          <div className="tabular-nums mt-1.5 text-xs text-slate-500">
            {toPersianDigits(report.totalDefectItems)} نقص از{' '}
            {toPersianDigits(report.totalItemsEvaluated)} آیتم بررسی‌شده
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            تعداد و درصد کل بخش‌های دارای نقص
          </div>
          <div className="tabular-nums mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-700">
              {formatPercent(report.overallRowDefectPercent)}
            </span>
            <span className="text-sm font-semibold text-slate-700">
              ({toPersianDigits(report.totalDefectiveRows)} مورد)
            </span>
          </div>
          <div className="tabular-nums mt-1.5 text-xs text-slate-500">
            {toPersianDigits(report.totalDefectiveRows)} بخش دارای نقص از{' '}
            {toPersianDigits(report.totalRowsEvaluated)} بخش بررسی‌شده
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            آمار توصیفی نقص در هر پرونده
          </div>
          <div className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            میانگین {toPersianDigits(report.meanDefectsPerRecord.toFixed(2))} نقص
          </div>
          <div className="tabular-nums mt-1.5 text-xs text-slate-600">
            میانه: {toPersianDigits(report.medianDefectsPerRecord)} · بیشینه در یک پرونده:{' '}
            {toPersianDigits(report.maxDefectsPerRecord)} نقص
          </div>
        </div>
      </section>

      {report.totalRecords === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            در این بازه زمانی و فیلتر انتخابی، پرونده‌ای برای تحلیل وجود ندارد.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            بازه زمانی را گسترش دهید یا بخش / پزشک دیگری را انتخاب کنید.
          </p>
        </div>
      ) : (
        <>
          {/* Monthly Volume & Defect Trend + Pareto Row Analysis */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Monthly Evaluated Records */}
            <section
              aria-label="تعداد کل پرونده‌های بستری چک شده در هر ماه"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  تعداد پرونده‌های بستری چک‌شده در هر ماه
                </h2>
                <span className="tabular-nums text-xs text-slate-500">
                  {toPersianDigits(report.monthlyCounts.length)} ماه
                </span>
              </div>

              {/* Monthly Bar Chart */}
              <div className="mb-5 flex h-44 items-end gap-3 border-b border-slate-200 pb-2 pt-4">
                {report.monthlyCounts.map((m) => {
                  const heightPct = Math.max(
                    12,
                    Math.round((m.recordCount / maxMonthlyCount) * 100)
                  );
                  return (
                    <div
                      key={m.jalaliYearMonth}
                      className="flex flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="tabular-nums text-xs font-bold text-slate-900">
                        {toPersianDigits(m.recordCount)}
                      </span>
                      <div className="flex h-28 w-full max-w-[44px] items-end">
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full rounded-t-md bg-teal-700 transition-all"
                          title={`${m.label}: ${m.recordCount} پرونده`}
                        />
                      </div>
                      <span className="max-w-full truncate text-[11px] font-medium text-slate-600">
                        {m.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Monthly Tabular Details (Counts + Percentages) */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-semibold">ماه</th>
                      <th className="py-2 text-left font-semibold">تعداد پرونده</th>
                      <th className="py-2 text-left font-semibold">نقص آیتمی (تعداد / درصد)</th>
                      <th className="py-2 text-left font-semibold">بخش ناقص (تعداد / درصد)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.monthlyCounts.map((m) => (
                      <tr key={m.jalaliYearMonth}>
                        <td className="py-2.5 font-semibold text-slate-800">
                          {m.label}
                        </td>
                        <td className="tabular-nums py-2.5 text-left font-semibold text-slate-900">
                          {toPersianDigits(m.recordCount)} پرونده
                        </td>
                        <td className="tabular-nums py-2.5 text-left text-red-700">
                          {toPersianDigits(m.defectItemsCount)} ({formatPercent(m.itemDefectPercent)})
                        </td>
                        <td className="tabular-nums py-2.5 text-left text-amber-700">
                          {toPersianDigits(m.defectiveRowsCount)} ({formatPercent(m.rowDefectPercent)})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Pareto & Section Error Ranking with Iranian Color Coding */}
            <section
              aria-label="تحلیل پارتو و درصد بخش‌های با بیشترین خطا"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    بخش‌های با بیشترین خطا و تحلیل پارتو (۸۰/۲۰)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    تعداد و درصد خطای هر برگه با رنگ استاندارد پرونده پزشکی و سهم تجمعی پارتو
                  </p>
                </div>
              </div>

              <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto pl-1">
                {report.rowErrorBreakdown.map((row) => {
                  const barWidth = Math.min(100, Math.round(row.rowDefectPercent));
                  return (
                    <div
                      key={row.rowId}
                      className="py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex items-center gap-2 font-semibold text-slate-900">
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: row.sheetColorHex }}
                            className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/10"
                          />
                          {row.title}
                        </span>
                        <span
                          className={`tabular-nums shrink-0 text-xs font-bold ${
                            row.rowDefectPercent > 0
                              ? 'text-red-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {toPersianDigits(row.defectiveCount)} از{' '}
                          {toPersianDigits(row.evaluatedCount)} (
                          {formatPercent(row.rowDefectPercent)})
                        </span>
                      </div>

                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor:
                              row.rowDefectPercent > 0
                                ? row.sheetColorHex
                                : '#10B981',
                          }}
                          className="h-full rounded-full"
                        />
                      </div>

                      <div className="tabular-nums mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span>
                          نقص آیتمی: {toPersianDigits(row.itemDefectCount)} از{' '}
                          {toPersianDigits(row.itemEvaluatedCount)} (
                          {formatPercent(row.itemDefectPercent)})
                        </span>
                        <span>
                          سهم پارتو: {formatPercent(row.shareOfAllDefectsPercent)}
                          {row.isParetoVitalFew && ' · اولویت اصلاح (۸۰٪ پارتو)'}
                        </span>
                      </div>
                      {row.topDefectiveItemLabel && (
                        <div className="mt-0.5 truncate text-[11px] text-slate-500">
                          پرتکرارترین نقص: {row.topDefectiveItemLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Severity Distribution + Top 10 Defective Sub-Items */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Defect Severity Frequency Distribution */}
            <section
              aria-label="توزیع فراوانی شدت نقص در پرونده‌ها"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5"
            >
              <div className="mb-4 border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  توزیع فراوانی شدت نقص در پرونده‌ها
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  دسته‌بندی پرونده‌ها بر اساس تعداد نواقص ثبت‌شده در هر پرونده
                </p>
              </div>

              <div className="space-y-4">
                {report.severityDistribution.map((bucket) => {
                  const barColor =
                    bucket.key === 'zero'
                      ? 'bg-emerald-600'
                      : bucket.key === 'low'
                      ? 'bg-amber-500'
                      : bucket.key === 'medium'
                      ? 'bg-orange-600'
                      : 'bg-red-600';
                  return (
                    <div key={bucket.key}>
                      <div className="mb-1.5 flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-semibold text-slate-800">
                          {bucket.label}
                        </span>
                        <span className="tabular-nums font-bold text-slate-900">
                          {toPersianDigits(bucket.count)} پرونده (
                          {formatPercent(bucket.percent)})
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{ width: `${Math.round(bucket.percent)}%` }}
                          className={`h-full rounded-full ${barColor}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Top 10 Specific Defective Sub-Items */}
            <section
              aria-label="پرتکرارترین آیتم‌های دارای نقص در سطح بیمارستان"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    پرتکرارترین آیتم‌های دارای نقص (گلوگاه‌های مستندسازی)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    دقیق‌ترین موارد نیازمند تذکر و آموزش به بخش‌ها
                  </p>
                </div>
                <span className="tabular-nums text-xs text-slate-500">
                  {toPersianDigits(report.topDefectiveItems.length)} مورد
                </span>
              </div>

              {report.topDefectiveItems.length === 0 ? (
                <p className="py-8 text-center text-sm font-medium text-emerald-700">
                  هیچ آیتم دارای نقصی در این بازه ثبت نشده است.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2 font-semibold">عنوان برگه</th>
                        <th className="py-2 font-semibold">آیتم دارای نقص</th>
                        <th className="py-2 text-left font-semibold">تعداد نقص</th>
                        <th className="py-2 text-left font-semibold">درصد خطا</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.topDefectiveItems.map((item) => (
                        <tr key={item.itemId}>
                          <td className="py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                aria-hidden="true"
                                style={{ backgroundColor: item.sheetColorHex }}
                                className="h-2.5 w-2.5 rounded-xs"
                              />
                              {item.rowTitle}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-700">{item.itemLabel}</td>
                          <td className="tabular-nums py-2.5 text-left font-bold text-red-700 whitespace-nowrap">
                            {toPersianDigits(item.defectCount)} از{' '}
                            {toPersianDigits(item.evaluatedCount)}
                          </td>
                          <td className="tabular-nums py-2.5 text-left font-bold text-red-700">
                            {formatPercent(item.defectPercent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Ward Breakdown & Physician Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Ward Breakdown */}
            <section
              aria-label="گزارش تعداد بستری و درصد نواقص هر بخش"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6"
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  تعداد بستری‌ها و نواقص هر بخش (تعداد و درصد)
                </h2>
                <span className="tabular-nums text-xs text-slate-500">
                  {toPersianDigits(report.wardBreakdown.length)} بخش
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 font-semibold text-slate-500">
                      <th className="py-2.5">بخش بستری</th>
                      <th className="py-2.5 text-left">تعداد بستری</th>
                      <th className="py-2.5 text-left">نقص آیتمی</th>
                      <th className="py-2.5 text-left">بخش ناقص</th>
                      <th className="py-2.5 text-left">بی‌نقص</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.wardBreakdown.map((w) => {
                      const isHighlighted =
                        mode === 'ward' && selectedWard === w.ward;
                      return (
                        <tr
                          key={w.ward}
                          className={
                            isHighlighted ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                          }
                        >
                          <td className="py-2.5 font-semibold text-slate-900">
                            {w.ward}
                          </td>
                          <td className="tabular-nums py-2.5 text-left font-bold text-slate-900">
                            {toPersianDigits(w.totalAdmissions)}
                          </td>
                          <td className="tabular-nums py-2.5 text-left font-semibold text-red-700">
                            {toPersianDigits(w.totalDefectItems)} (
                            {formatPercent(w.itemDefectPercent)})
                          </td>
                          <td className="tabular-nums py-2.5 text-left text-amber-700">
                            {toPersianDigits(w.totalDefectiveRows)} (
                            {formatPercent(w.rowDefectPercent)})
                          </td>
                          <td className="tabular-nums py-2.5 text-left text-emerald-700">
                            {toPersianDigits(w.zeroDefectCount)} (
                            {formatPercent(w.zeroDefectPercent)})
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Physician Breakdown */}
            <section
              aria-label="گزارش تعداد بستری و درصد نواقص هر پزشک"
              className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6"
            >
              <div className="mb-3 flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  تعداد بستری‌ها و نواقص هر پزشک (تعداد و درصد)
                </h2>
                <span className="tabular-nums text-xs text-slate-500">
                  {toPersianDigits(filteredPhysicianTable.length)} پزشک
                </span>
              </div>

              <div className="no-print relative mb-3">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={physicianTableQuery}
                  onChange={(e) => setPhysicianTableQuery(e.target.value)}
                  placeholder="فیلتر سریع نام پزشک در جدول..."
                  aria-label="جستجوی پزشک در جدول تحلیلی"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-8 pl-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="max-h-96 overflow-x-auto overflow-y-auto">
                <table className="w-full border-collapse text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 font-semibold text-slate-500">
                      <th className="py-2.5">نام پزشک معالج</th>
                      <th className="py-2.5 text-left">تعداد بستری</th>
                      <th className="py-2.5 text-left">نقص آیتمی</th>
                      <th className="py-2.5 text-left">بخش ناقص</th>
                      <th className="py-2.5 text-left">میانگین/پرونده</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPhysicianTable.map((doc) => {
                      const isHighlighted =
                        mode === 'physician' &&
                        selectedPhysician === doc.physicianName;
                      return (
                        <tr
                          key={doc.physicianName}
                          className={
                            isHighlighted ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                          }
                        >
                          <td className="py-2.5 font-semibold text-slate-900">
                            {doc.physicianName}
                          </td>
                          <td className="tabular-nums py-2.5 text-left font-bold text-slate-900">
                            {toPersianDigits(doc.totalAdmissions)}
                          </td>
                          <td className="tabular-nums py-2.5 text-left font-semibold text-red-700">
                            {toPersianDigits(doc.totalDefectItems)} (
                            {formatPercent(doc.itemDefectPercent)})
                          </td>
                          <td className="tabular-nums py-2.5 text-left text-amber-700">
                            {toPersianDigits(doc.totalDefectiveRows)} (
                            {formatPercent(doc.rowDefectPercent)})
                          </td>
                          <td className="tabular-nums py-2.5 text-left text-slate-700">
                            {toPersianDigits(doc.meanDefectsPerRecord.toFixed(1))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
