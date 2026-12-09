import React, { useMemo, useState } from 'react';
import {
  Building2,
  ClipboardEdit,
  FilePlus2,
  Search,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import type { AuditRecord, Physician } from '../types/audit';
import { computeRecordSummary, normalizeSearchText } from '../utils/analytics';
import { buildPhysicianOptions, buildWardOptions } from '../utils/comboboxOptions';
import { getTodayJalali, toPersianDigits } from '../utils/jalali';
import { BrandLogo } from './BrandLogo';
import { SearchableCombobox } from './SearchableCombobox';

interface RecordsListViewProps {
  records: AuditRecord[];
  physicians: Physician[];
  onEditRecord: (record: AuditRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onNewRecord: () => void;
}

export const RecordsListView: React.FC<RecordsListViewProps> = ({
  records,
  physicians,
  onEditRecord,
  onDeleteRecord,
  onNewRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [physicianFilter, setPhysicianFilter] = useState('ALL');
  const [defectFilter, setDefectFilter] = useState<'all' | 'clean' | 'defective'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const wardOptions = useMemo(() => buildWardOptions(), []);

  const physicianOptions = useMemo(
    () => buildPhysicianOptions(physicians, records),
    [physicians, records]
  );

  const medicalCodeByPhysician = useMemo(() => {
    const map = new Map<string, string>();
    for (const doc of physicians) {
      if (doc.name.trim() && doc.medicalCode?.trim()) {
        map.set(doc.name.trim(), doc.medicalCode.trim());
      }
    }
    return map;
  }, [physicians]);

  const activeRecords = useMemo(
    () =>
      records
        .filter((r) => !r.deletedAt)
        .sort(
          (a, b) =>
            b.dischargeDateISO.localeCompare(a.dischargeDateISO) ||
            b.updatedAt.localeCompare(a.updatedAt)
        ),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return activeRecords.filter((r) => {
      if (wardFilter !== 'ALL' && r.ward !== wardFilter) return false;
      if (physicianFilter !== 'ALL' && r.physicianName !== physicianFilter) return false;
      if (defectFilter !== 'all') {
        const summary = computeRecordSummary(r);
        if (defectFilter === 'clean' && summary.defectItemsCount > 0) return false;
        if (defectFilter === 'defective' && summary.defectItemsCount === 0) return false;
      }
      if (!q) return true;
      const medicalCode = medicalCodeByPhysician.get(r.physicianName.trim()) ?? '';
      const hay = normalizeSearchText(
        `${r.patientName} ${r.serialNumber} ${r.physicianName} ${medicalCode} ${r.ward}`
      );
      return hay.includes(q);
    });
  }, [
    activeRecords,
    searchQuery,
    wardFilter,
    physicianFilter,
    defectFilter,
    medicalCodeByPhysician,
  ]);

  return (
    <div className="space-y-6">
      {/* Print-only Branded Letterhead */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-teal-700 pb-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo className="h-12 w-auto text-teal-800 shrink-0" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              فهرست پرونده‌های ارزیابی‌شده
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              سامانه ارزیابی کمی پرونده‌های پزشکی بیمارستان
            </p>
          </div>
        </div>
        <div className="tabular-nums text-left text-xs text-slate-600">
          تاریخ چاپ: {toPersianDigits(getTodayJalali())}
        </div>
      </div>

      <div className="no-print flex flex-col gap-3 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            پرونده‌های ثبت‌شده
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            مشاهده، جستجو و ویرایش پرونده‌های ارزیابی‌شده
          </p>
        </div>
        <button
          type="button"
          onClick={onNewRecord}
          className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" />
          ثبت پرونده جدید
        </button>
      </div>

      {/* Unified Search & Filter Panel */}
      <div className="no-print relative z-20 space-y-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-center">
          <div className="relative lg:col-span-7">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو بر اساس نام بیمار، شماره سریال، پزشک یا کد نظام پزشکی..."
              aria-label="جستجوی پرونده‌ها"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
            />
          </div>

          <div className="flex min-h-[44px] rounded-lg bg-slate-100 p-1 dark:bg-slate-800 lg:col-span-5">
            <button
              type="button"
              onClick={() => setDefectFilter('all')}
              className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                defectFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              همه ({toPersianDigits(activeRecords.length)})
            </button>
            <button
              type="button"
              onClick={() => setDefectFilter('defective')}
              className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                defectFilter === 'defective'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              دارای نقص
            </button>
            <button
              type="button"
              onClick={() => setDefectFilter('clean')}
              className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                defectFilter === 'clean'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              بدون نقص
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 dark:border-slate-800 sm:grid-cols-2">
          <SearchableCombobox
            id="records-ward-filter"
            label="بخش بستری"
            labelIcon={<Building2 className="h-3.5 w-3.5" />}
            placeholder="انتخاب یا جستجوی بخش بستری..."
            searchPlaceholder="تایپ نام بخش (مثلاً آی‌سی‌یو)..."
            value={wardFilter}
            options={wardOptions}
            allowAllOption={{ value: 'ALL', label: 'همه بخش‌های بیمارستان' }}
            onChange={(val) => setWardFilter(val || 'ALL')}
          />

          <SearchableCombobox
            id="records-physician-filter"
            label="پزشک معالج"
            labelIcon={<Stethoscope className="h-3.5 w-3.5" />}
            placeholder="انتخاب یا جستجوی پزشک معالج..."
            searchPlaceholder="تایپ نام پزشک، تخصص یا کد نظام پزشکی..."
            value={physicianFilter}
            options={physicianOptions}
            allowAllOption={{ value: 'ALL', label: 'همه پزشکان بیمارستان' }}
            onChange={(val) => setPhysicianFilter(val || 'ALL')}
          />
        </div>
      </div>

      {/* Empty State */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
            هیچ پرونده‌ای با این مشخصات یافت نشد.
          </p>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            می‌توانید فیلترهای جستجو را تغییر دهید یا یک پرونده جدید ثبت کنید.
          </p>
          <button
            type="button"
            onClick={onNewRecord}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <FilePlus2 className="h-4 w-4" />
            ثبت اولین پرونده
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900 md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                    <th className="px-4 py-3">نام بیمار</th>
                    <th className="px-4 py-3">شماره سریال</th>
                    <th className="px-4 py-3">تاریخ ترخیص</th>
                    <th className="px-4 py-3">بخش بستری</th>
                    <th className="px-4 py-3">پزشک معالج</th>
                    <th className="px-4 py-3 text-left">وضعیت نواقص (تعداد و درصد)</th>
                    <th className="px-4 py-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredRecords.map((rec) => {
                    const summary = computeRecordSummary(rec);
                    const isConfirming = confirmDeleteId === rec.id;
                    const compliancePct = Math.max(
                      0,
                      Math.min(100, 100 - summary.itemDefectPercent)
                    );
                    const severityTone =
                      summary.defectItemsCount === 0
                        ? 'emerald'
                        : summary.itemDefectPercent <= 10
                        ? 'amber'
                        : 'red';

                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/45"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                                severityTone === 'emerald'
                                  ? 'bg-emerald-500'
                                  : severityTone === 'amber'
                                  ? 'bg-amber-500'
                                  : 'bg-red-500'
                              }`}
                            />
                            <span>{rec.patientName}</span>
                          </div>
                        </td>
                        <td className="tabular-nums px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                          {toPersianDigits(rec.serialNumber)}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-slate-700 dark:text-slate-300">
                          {toPersianDigits(rec.dischargeDateJalali)}
                        </td>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{rec.ward}</td>
                        <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                          {rec.physicianName}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-left">
                          <div className="mr-auto max-w-[190px] space-y-1">
                            {summary.defectItemsCount > 0 ? (
                              <span
                                className={`font-bold ${
                                  severityTone === 'amber'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-red-700 dark:text-red-400'
                                }`}
                              >
                                {toPersianDigits(summary.defectItemsCount)} نقص (
                                {toPersianDigits(summary.itemDefectPercent.toFixed(1))}٪)
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                ۰ نقص (۱۰۰٪ کامل)
                              </span>
                            )}
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                style={{ width: `${compliancePct}%` }}
                                className={`h-full transition-all ${
                                  severityTone === 'emerald'
                                    ? 'bg-emerald-500'
                                    : severityTone === 'amber'
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                                }`}
                              />
                            </div>
                            {summary.defectItemsCount > 0 && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {toPersianDigits(summary.defectiveRowsCount)} بخش از{' '}
                                {toPersianDigits(summary.totalRowsEvaluated)} (
                                {toPersianDigits(summary.rowDefectPercent.toFixed(1))}٪)
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-left">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEditRecord(rec)}
                              aria-label={`ویرایش پرونده ${rec.patientName}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:bg-teal-950/60 dark:hover:text-teal-300 whitespace-nowrap"
                            >
                              <ClipboardEdit className="h-3.5 w-3.5" />
                              مشاهده / ویرایش
                            </button>

                            {isConfirming ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteRecord(rec.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                >
                                  تایید حذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                >
                                  لغو
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                aria-label={`حذف پرونده ${rec.patientName}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {filteredRecords.map((rec) => {
              const summary = computeRecordSummary(rec);
              const compliancePct = Math.max(
                0,
                Math.min(100, 100 - summary.itemDefectPercent)
              );
              const severityTone =
                summary.defectItemsCount === 0
                  ? 'emerald'
                  : summary.itemDefectPercent <= 10
                  ? 'amber'
                  : 'red';
              return (
                <div
                  key={rec.id}
                  className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900"
                >
                  <div
                    className={`h-1 w-full ${
                      severityTone === 'emerald'
                        ? 'bg-emerald-500'
                        : severityTone === 'amber'
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                  />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {rec.patientName}
                        </h3>
                        <div className="tabular-nums mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            سریال {toPersianDigits(rec.serialNumber)}
                          </span>
                          <span>{rec.ward}</span>
                          <span aria-hidden="true">·</span>
                          <span>{toPersianDigits(rec.dischargeDateJalali)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.physicianName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          style={{ width: `${compliancePct}%` }}
                          className={`h-full ${
                            severityTone === 'emerald'
                              ? 'bg-emerald-500'
                              : severityTone === 'amber'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                          }`}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="tabular-nums text-xs font-semibold">
                          {summary.defectItemsCount > 0 ? (
                            <span
                              className={
                                severityTone === 'amber'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-red-700 dark:text-red-400'
                              }
                            >
                              {toPersianDigits(summary.defectItemsCount)} نقص در{' '}
                              {toPersianDigits(summary.defectiveRowsCount)} بخش (
                              {toPersianDigits(summary.itemDefectPercent.toFixed(1))}٪)
                            </span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400">
                              ۰ نقص (۱۰۰٪ کامل)
                            </span>
                          )}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-950/60"
                          >
                            <ClipboardEdit className="h-3.5 w-3.5" />
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            aria-label={`حذف پرونده ${rec.patientName}`}
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
