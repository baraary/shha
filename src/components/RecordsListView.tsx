import React, { useMemo, useState } from 'react';
import {
  ClipboardEdit,
  FilePlus2,
  Search,
  Trash2,
} from 'lucide-react';
import { WARDS } from '../data/checklistSchema';
import type { AuditRecord } from '../types/audit';
import { computeRecordSummary, normalizeSearchText } from '../utils/analytics';
import { toPersianDigits } from '../utils/jalali';

interface RecordsListViewProps {
  records: AuditRecord[];
  onEditRecord: (record: AuditRecord) => void;
  onDeleteRecord: (recordId: string) => void;
  onNewRecord: () => void;
}

export const RecordsListView: React.FC<RecordsListViewProps> = ({
  records,
  onEditRecord,
  onDeleteRecord,
  onNewRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [wardFilter, setWardFilter] = useState('ALL');
  const [defectFilter, setDefectFilter] = useState<'all' | 'clean' | 'defective'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
      if (defectFilter !== 'all') {
        const summary = computeRecordSummary(r);
        if (defectFilter === 'clean' && summary.defectItemsCount > 0) return false;
        if (defectFilter === 'defective' && summary.defectItemsCount === 0) return false;
      }
      if (!q) return true;
      const hay = normalizeSearchText(
        `${r.patientName} ${r.serialNumber} ${r.physicianName} ${r.ward}`
      );
      return hay.includes(q);
    });
  }, [activeRecords, searchQuery, wardFilter, defectFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            پرونده‌های ثبت‌شده
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            مشاهده، جستجو و ویرایش پرونده‌های ارزیابی‌شده
          </p>
        </div>
        <button
          type="button"
          onClick={onNewRecord}
          className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" />
          ثبت پرونده جدید
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس نام بیمار، شماره سریال یا پزشک..."
            aria-label="جستجوی پرونده‌ها"
            className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            aria-label="فیلتر بر اساس بخش بستری"
            className="min-h-[42px] w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
          >
            <option value="ALL">همه بخش‌های بستری</option>
            {WARDS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-1 md:col-span-4">
          <button
            type="button"
            onClick={() => setDefectFilter('all')}
            className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              defectFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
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
                : 'text-slate-600 hover:text-slate-900'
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
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            بدون نقص
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-base font-semibold text-slate-800">
            هیچ پرونده‌ای با این مشخصات یافت نشد.
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            می‌توانید فیلترهای جستجو را تغییر دهید یا یک پرونده جدید ثبت کنید.
          </p>
          <button
            type="button"
            onClick={onNewRecord}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <FilePlus2 className="h-4 w-4" />
            ثبت اولین پرونده
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3">نام بیمار</th>
                    <th className="px-4 py-3">شماره سریال</th>
                    <th className="px-4 py-3">تاریخ ترخیص</th>
                    <th className="px-4 py-3">بخش بستری</th>
                    <th className="px-4 py-3">پزشک معالج</th>
                    <th className="px-4 py-3 text-left">وضعیت نواقص (تعداد و درصد)</th>
                    <th className="px-4 py-3 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((rec) => {
                    const summary = computeRecordSummary(rec);
                    const isConfirming = confirmDeleteId === rec.id;

                    return (
                      <tr
                        key={rec.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {rec.patientName}
                        </td>
                        <td className="tabular-nums px-4 py-3 font-medium text-slate-700">
                          {toPersianDigits(rec.serialNumber)}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-slate-700">
                          {toPersianDigits(rec.dischargeDateJalali)}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{rec.ward}</td>
                        <td className="px-4 py-3 text-slate-800">
                          {rec.physicianName}
                        </td>
                        <td className="tabular-nums px-4 py-3 text-left">
                          {summary.defectItemsCount > 0 ? (
                            <div>
                              <span className="font-bold text-red-700">
                                {toPersianDigits(summary.defectItemsCount)} نقص (
                                {toPersianDigits(summary.itemDefectPercent.toFixed(1))}٪)
                              </span>
                              <div className="text-xs text-slate-500">
                                {toPersianDigits(summary.defectiveRowsCount)} بخش از{' '}
                                {toPersianDigits(summary.totalRowsEvaluated)} (
                                {toPersianDigits(summary.rowDefectPercent.toFixed(1))}٪)
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-emerald-700">
                              ۰ نقص (۱۰۰٪ کامل)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-left">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEditRecord(rec)}
                              aria-label={`ویرایش پرونده ${rec.patientName}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 whitespace-nowrap"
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
                                  className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
                                >
                                  لغو
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(rec.id)}
                                aria-label={`حذف پرونده ${rec.patientName}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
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
              return (
                <div
                  key={rec.id}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {rec.patientName}
                      </h3>
                      <div className="tabular-nums mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        <span>سریال {toPersianDigits(rec.serialNumber)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.ward}</span>
                        <span aria-hidden="true">·</span>
                        <span>{toPersianDigits(rec.dischargeDateJalali)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.physicianName}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="tabular-nums text-xs font-semibold">
                      {summary.defectItemsCount > 0 ? (
                        <span className="text-red-700">
                          {toPersianDigits(summary.defectItemsCount)} نقص در{' '}
                          {toPersianDigits(summary.defectiveRowsCount)} بخش (
                          {toPersianDigits(summary.itemDefectPercent.toFixed(1))}٪)
                        </span>
                      ) : (
                        <span className="text-emerald-700">۰ نقص (کامل)</span>
                      )}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditRecord(rec)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                      >
                        <ClipboardEdit className="h-3.5 w-3.5" />
                        ویرایش
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label={`حذف پرونده ${rec.patientName}`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
