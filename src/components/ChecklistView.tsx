import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FilePlus2,
  Hash,
  Printer,
  RotateCcw,
  Save,
  Stethoscope,
  User,
  XCircle,
} from 'lucide-react';
import {
  CHECKLIST_ROWS,
  TOTAL_CHECKLIST_ITEMS,
} from '../data/checklistSchema';
import type { AuditRecord, ItemEvaluation, Physician } from '../types/audit';
import { buildPhysicianOptions, buildWardOptions } from '../utils/comboboxOptions';
import {
  getTodayJalali,
  jalaliStringToISO,
  normalizeDigits,
  toPersianDigits,
} from '../utils/jalali';
import { BrandLogo } from './BrandLogo';
import { JalaliDatePicker } from './JalaliDatePicker';
import { SearchableCombobox } from './SearchableCombobox';

interface ChecklistViewProps {
  editingRecord: AuditRecord | null;
  records: AuditRecord[];
  physicians: Physician[];
  onQuickAddPhysician: (name: string) => Physician;
  onSaveRecord: (record: AuditRecord) => void;
  onCancelEdit: () => void;
}

interface FormErrors {
  patientName?: string;
  serialNumber?: string;
  dischargeDateJalali?: string;
  ward?: string;
  physicianName?: string;
}

export const ChecklistView: React.FC<ChecklistViewProps> = ({
  editingRecord,
  records,
  physicians,
  onQuickAddPhysician,
  onSaveRecord,
  onCancelEdit,
}) => {
  const [patientName, setPatientName] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [dischargeDateJalali, setDischargeDateJalali] = useState(getTodayJalali());
  const [ward, setWard] = useState('');
  const [physicianName, setPhysicianName] = useState('');
  const [physicianId, setPhysicianId] = useState('');
  const [evaluations, setEvaluations] = useState<Record<string, ItemEvaluation>>({});
  const [collapsedRows, setCollapsedRows] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const justSavedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (editingRecord) {
      setPatientName(editingRecord.patientName);
      setSerialNumber(editingRecord.serialNumber ?? '');
      setDischargeDateJalali(editingRecord.dischargeDateJalali);
      setWard(editingRecord.ward);
      setPhysicianName(editingRecord.physicianName);
      setPhysicianId(editingRecord.physicianId);
      setEvaluations({ ...editingRecord.evaluations });
      setErrors({});
      if (justSavedIdRef.current === editingRecord.id) {
        justSavedIdRef.current = null;
      } else {
        setSaveFeedback(null);
      }
    } else {
      resetFormFields();
      if (justSavedIdRef.current === 'NEXT') {
        justSavedIdRef.current = null;
      } else {
        setSaveFeedback(null);
      }
    }
  }, [editingRecord]);

  function resetFormFields() {
    setPatientName('');
    setSerialNumber('');
    setDischargeDateJalali(getTodayJalali());
    setWard('');
    setPhysicianName('');
    setPhysicianId('');
    setEvaluations({});
    setCollapsedRows({});
    setErrors({});
  }

  const wardOptions = useMemo(() => buildWardOptions(), []);

  const physicianOptions = useMemo(
    () => buildPhysicianOptions(physicians),
    [physicians]
  );

  const duplicateSerialRecord = useMemo(() => {
    const clean = normalizeDigits(serialNumber).trim();
    if (!clean) return null;
    return (
      records.find(
        (r) =>
          !r.deletedAt &&
          r.id !== editingRecord?.id &&
          normalizeDigits(r.serialNumber).trim() === clean
      ) ?? null
    );
  }, [serialNumber, records, editingRecord]);

  const stats = useMemo(() => {
    let evaluatedCount = 0;
    let completeCount = 0;
    let defectCount = 0;
    let defectiveRows = 0;
    const defectiveRowSummaries: { id: string; title: string; count: number }[] = [];

    for (const row of CHECKLIST_ROWS) {
      let rowDefects = 0;
      for (const item of row.items) {
        const val = evaluations[item.id];
        if (val === 'complete') {
          evaluatedCount += 1;
          completeCount += 1;
        } else if (val === 'defect') {
          evaluatedCount += 1;
          defectCount += 1;
          rowDefects += 1;
        }
      }
      if (rowDefects > 0) {
        defectiveRows += 1;
        defectiveRowSummaries.push({
          id: row.id,
          title: row.title,
          count: rowDefects,
        });
      }
    }

    return {
      evaluatedCount,
      completeCount,
      defectCount,
      defectiveRows,
      defectiveRowSummaries,
      completePct: (completeCount / TOTAL_CHECKLIST_ITEMS) * 100,
      defectPct: (defectCount / TOTAL_CHECKLIST_ITEMS) * 100,
    };
  }, [evaluations]);

  const handleSetItem = (itemId: string, value: 'complete' | 'defect') => {
    setEvaluations((prev) => ({
      ...prev,
      [itemId]: prev[itemId] === value ? null : value,
    }));
  };

  const handleCompleteRow = (rowId: string) => {
    const row = CHECKLIST_ROWS.find((r) => r.id === rowId);
    if (!row) return;
    setEvaluations((prev) => {
      const next = { ...prev };
      for (const item of row.items) {
        next[item.id] = 'complete';
      }
      return next;
    });
  };

  const handleFillRemainingComplete = () => {
    setEvaluations((prev) => {
      const next = { ...prev };
      for (const row of CHECKLIST_ROWS) {
        for (const item of row.items) {
          if (!next[item.id]) {
            next[item.id] = 'complete';
          }
        }
      }
      return next;
    });
  };

  const handleClearEvaluations = () => {
    setEvaluations({});
    setCollapsedRows({});
  };

  const toggleRowCollapsed = (rowId: string) => {
    setCollapsedRows((prev) => ({ ...prev, [rowId]: !prev[rowId] }));
  };

  const validateAndBuildRecord = (): AuditRecord | null => {
    const nextErrors: FormErrors = {};
    if (!patientName.trim()) {
      nextErrors.patientName = 'نام و نام خانوادگی بیمار را وارد کنید.';
    }
    if (!serialNumber.trim()) {
      nextErrors.serialNumber = 'شماره سریال پرونده را وارد کنید.';
    }
    const isoDate = jalaliStringToISO(dischargeDateJalali);
    if (!isoDate) {
      nextErrors.dischargeDateJalali =
        'تاریخ ترخیص معتبر (مثال: ۱۴۰۵/۰۹/۱۸) وارد کنید.';
    }
    if (!ward.trim()) {
      nextErrors.ward = 'بخش بستری را انتخاب کنید.';
    }
    if (!physicianName.trim()) {
      nextErrors.physicianName = 'پزشک معالج را انتخاب کنید.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !isoDate) {
      return null;
    }

    const now = new Date().toISOString();
    const matchedDoc = physicians.find((p) => p.name === physicianName);

    return {
      id:
        editingRecord?.id ??
        `rec-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      patientName: patientName.trim(),
      serialNumber: normalizeDigits(serialNumber).trim(),
      dischargeDateJalali: normalizeDigits(dischargeDateJalali).trim(),
      dischargeDateISO: isoDate,
      ward: ward.trim(),
      physicianId: matchedDoc?.id ?? (physicianId || 'manual'),
      physicianName: physicianName.trim(),
      evaluations: { ...evaluations },
      createdAt: editingRecord?.createdAt ?? now,
      updatedAt: now,
      deletedAt: null,
    };
  };

  const handleSubmit = (e: React.FormEvent, startNextAfterSave = false) => {
    e.preventDefault();
    const built = validateAndBuildRecord();
    if (!built) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (startNextAfterSave) {
      justSavedIdRef.current = 'NEXT';
      onSaveRecord(built);
      onCancelEdit();
      resetFormFields();
      setSaveFeedback(
        `پرونده «${built.patientName}» (سریال ${toPersianDigits(
          built.serialNumber
        )}) ذخیره شد. فرم برای پرونده جدید آماده است.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      justSavedIdRef.current = built.id;
      onSaveRecord(built);
      setSaveFeedback(
        editingRecord
          ? `تغییرات پرونده «${built.patientName}» ذخیره شد.`
          : `پرونده «${built.patientName}» (سریال ${toPersianDigits(
              built.serialNumber
            )}) با موفقیت ثبت شد.`
      );
    }
  };

  return (
    <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6" noValidate>
      {/* Print-only Branded Letterhead */}
      <div className="hidden print:flex items-center justify-between border-b-2 border-teal-700 pb-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo className="h-12 w-auto text-teal-800 shrink-0" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              فرم ارزیابی کمی پرونده پزشکی بیمارستان
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              ارزیابی کمی برگه‌های پرونده بر اساس استاندارد مدارک پزشکی ایران
            </p>
          </div>
        </div>
        <div className="tabular-nums text-left text-xs text-slate-600">
          <div>تاریخ چاپ: {toPersianDigits(getTodayJalali())}</div>
          <div>سامانه ممیزی پرونده پزشکی</div>
        </div>
      </div>

      {/* Page Title */}
      <div className="no-print flex flex-col gap-3 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            {editingRecord
              ? `ویرایش چک لیست پرونده: ${editingRecord.patientName}`
              : 'چک لیست ارزیابی کمی پرونده‌های پزشکی'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            ارزیابی کمی برگه‌های پرونده بر اساس ترتیب چیدمان و رنگ‌بندی استاندارد مدارک پزشکی ایران
          </p>
        </div>
        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="h-4 w-4" />
            انصراف و ثبت پرونده جدید
          </button>
        )}
      </div>

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <span className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
            {saveFeedback}
          </span>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline dark:text-emerald-300"
          >
            بستن
          </button>
        </div>
      )}

      {/* Primary Required Patient & Admission Header */}
      <section
        aria-label="مشخصات پایه بیمار و بستری"
        className="relative z-20 rounded-xl border border-slate-200/90 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="h-1.5 w-full rounded-t-xl bg-teal-700 dark:bg-teal-600" />
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              مشخصات پرونده بیمار
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              تمامی فیلدهای ستاره‌دار الزامی هستند
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {/* 1. نام و نام خانوادگی بیمار */}
            <div className="lg:col-span-2">
              <label
                htmlFor="patient-name-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                <span className="text-teal-700 dark:text-teal-400" aria-hidden="true">
                  <User className="h-3.5 w-3.5" />
                </span>
                <span>نام و نام خانوادگی بیمار:</span>
                <span className="text-red-600 dark:text-red-400" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="patient-name-input"
                type="text"
                required
                value={patientName}
                onChange={(e) => {
                  setPatientName(e.target.value);
                  if (errors.patientName) {
                    setErrors((p) => ({ ...p, patientName: undefined }));
                  }
                }}
                placeholder="مثال: علیرضا محمدی"
                className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                  errors.patientName
                    ? 'border-red-400 focus:border-red-500 dark:border-red-500/80'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 dark:border-slate-700 dark:focus:border-teal-500'
                }`}
              />
              {errors.patientName && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.patientName}
                </p>
              )}
            </div>

            {/* 2. شماره سریال (اجباری + ارقام فارسی + هشدار تکراری) */}
            <div className="lg:col-span-2">
              <label
                htmlFor="serial-number-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                <span className="text-teal-700 dark:text-teal-400" aria-hidden="true">
                  <Hash className="h-3.5 w-3.5" />
                </span>
                <span>شماره سریال:</span>
                <span className="text-red-600 dark:text-red-400" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="serial-number-input"
                type="text"
                required
                inputMode="numeric"
                value={toPersianDigits(serialNumber)}
                onChange={(e) => {
                  setSerialNumber(normalizeDigits(e.target.value));
                  if (errors.serialNumber) {
                    setErrors((p) => ({ ...p, serialNumber: undefined }));
                  }
                }}
                placeholder="مثال: ۴۰۵۸۸۲۱"
                className={`tabular-nums min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                  errors.serialNumber
                    ? 'border-red-400 focus:border-red-500 dark:border-red-500/80'
                    : duplicateSerialRecord
                    ? 'border-amber-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 dark:border-amber-500/70'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 dark:border-slate-700 dark:focus:border-teal-500'
                }`}
              />
              {errors.serialNumber && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.serialNumber}
                </p>
              )}
              {!errors.serialNumber && duplicateSerialRecord && (
                <p
                  role="status"
                  className="tabular-nums mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/90 px-2.5 py-1.5 text-[11px] leading-relaxed font-medium text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/45 dark:text-amber-200"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    هشدار: شماره سریال «{toPersianDigits(duplicateSerialRecord.serialNumber)}»
                    قبلاً برای پرونده «{duplicateSerialRecord.patientName}» (تاریخ{' '}
                    {toPersianDigits(duplicateSerialRecord.dischargeDateJalali)}) ثبت شده است.
                  </span>
                </p>
              )}
            </div>

            {/* 3. تاریخ ترخیص */}
            <div className="sm:col-span-2 lg:col-span-2">
              <JalaliDatePicker
                id="discharge-date-input"
                label="تاریخ ترخیص"
                labelIcon={<Calendar className="h-3.5 w-3.5" />}
                value={dischargeDateJalali}
                onChange={(val) => {
                  setDischargeDateJalali(val);
                  if (errors.dischargeDateJalali) {
                    setErrors((p) => ({ ...p, dischargeDateJalali: undefined }));
                  }
                }}
                required
                error={errors.dischargeDateJalali}
              />
            </div>

            {/* 4. بخش بستری */}
            <div className="lg:col-span-3">
              <SearchableCombobox
                id="ward-combobox"
                label="بخش بستری"
                labelIcon={<Building2 className="h-3.5 w-3.5" />}
                placeholder="انتخاب یا جستجوی بخش بستری..."
                searchPlaceholder="تایپ نام بخش (مثلاً آی‌سی‌یو)..."
                value={ward}
                options={wardOptions}
                onChange={(val) => {
                  setWard(val);
                  if (errors.ward) setErrors((p) => ({ ...p, ward: undefined }));
                }}
                required
                error={errors.ward}
              />
            </div>

            {/* 5. پزشک معالج */}
            <div className="lg:col-span-3">
              <SearchableCombobox
                id="physician-combobox"
                label="پزشک معالج"
                labelIcon={<Stethoscope className="h-3.5 w-3.5" />}
                placeholder="انتخاب یا جستجوی پزشک معالج..."
                searchPlaceholder="تایپ نام پزشک، تخصص یا کد نظام پزشکی..."
                value={physicianName}
                options={physicianOptions}
                onChange={(val) => {
                  setPhysicianName(val);
                  const found = physicians.find((p) => p.name === val);
                  setPhysicianId(found?.id ?? '');
                  if (errors.physicianName) {
                    setErrors((p) => ({ ...p, physicianName: undefined }));
                  }
                }}
                onQuickAdd={(newName) => {
                  const created = onQuickAddPhysician(newName);
                  setPhysicianName(created.name);
                  setPhysicianId(created.id);
                  if (errors.physicianName) {
                    setErrors((p) => ({ ...p, physicianName: undefined }));
                  }
                }}
                required
                error={errors.physicianName}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Checklist Progress & Quick Controls Toolbar */}
      <div className="sticky top-0 z-10 -mx-4 bg-slate-100/95 px-4 py-1.5 backdrop-blur transition-colors dark:bg-slate-950/95 sm:-mx-6 sm:px-6 md:top-[62px]">
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-2.5">
          <div className="flex-1 space-y-1.5">
            <div className="tabular-nums flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 sm:justify-start sm:text-sm">
              <span>
                ارزیابی:{' '}
                <strong className="font-bold text-slate-900 dark:text-slate-100">
                  {toPersianDigits(stats.evaluatedCount)}
                </strong>
                <span className="text-slate-400 dark:text-slate-500">/</span>
                {toPersianDigits(TOTAL_CHECKLIST_ITEMS)}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span>
                کامل:{' '}
                <strong className="font-bold text-emerald-700 dark:text-emerald-400">
                  {toPersianDigits(stats.completeCount)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span>
                نقص:{' '}
                <strong className="font-bold text-red-700 dark:text-red-400">
                  {toPersianDigits(stats.defectCount)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span>
                بخش ناقص:{' '}
                <strong className="font-bold text-slate-900 dark:text-slate-100">
                  {toPersianDigits(stats.defectiveRows)}
                </strong>
                <span className="text-slate-400 dark:text-slate-500">/</span>
                {toPersianDigits(CHECKLIST_ROWS.length)}
              </span>
            </div>

            {/* Visual Two-Tone Progress Bar */}
            <div
              role="progressbar"
              aria-label="پیشرفت ارزیابی چک‌لیست"
              aria-valuemin={0}
              aria-valuemax={TOTAL_CHECKLIST_ITEMS}
              aria-valuenow={stats.evaluatedCount}
              className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800"
            >
              <div
                style={{ width: `${stats.completePct}%` }}
                className="h-full bg-emerald-600 transition-all duration-300 dark:bg-emerald-500"
              />
              <div
                style={{ width: `${stats.defectPct}%` }}
                className="h-full bg-red-600 transition-all duration-300 dark:bg-red-500"
              />
            </div>
          </div>

          <div className="no-print grid grid-cols-2 gap-2 sm:flex sm:items-center sm:shrink-0">
            <button
              type="button"
              onClick={handleFillRemainingComplete}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300 dark:hover:bg-teal-900/70 sm:px-3.5 sm:text-xs whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5 shrink-0" />
              <span>تکمیل باقیمانده (بله/کامل)</span>
            </button>
            <button
              type="button"
              onClick={handleClearEvaluations}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 sm:px-3 sm:text-xs whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>پاک کردن گزینه‌ها</span>
            </button>
          </div>
        </div>
      </div>

      {/* 15 Color-Coded Collapsible Checklist Sections */}
      <div className="space-y-4">
        {CHECKLIST_ROWS.map((row) => {
          const rowDefects = row.items.filter(
            (i) => evaluations[i.id] === 'defect'
          ).length;
          const rowCompleted = row.items.filter(
            (i) => evaluations[i.id] === 'complete'
          ).length;
          const allRowDone = rowCompleted === row.items.length;
          const isCollapsed = !!collapsedRows[row.id];

          return (
            <section
              key={row.id}
              id={`section-${row.id}`}
              aria-labelledby={`row-heading-${row.id}`}
              className={`overflow-hidden rounded-xl border bg-white shadow-xs transition-colors dark:bg-slate-900 ${
                rowDefects > 0
                  ? 'border-red-300/80 dark:border-red-800/80'
                  : allRowDone
                  ? 'border-emerald-300/80 dark:border-emerald-800/80'
                  : 'border-slate-200/90 dark:border-slate-800'
              }`}
            >
              {/* Iranian MOH Standard Sheet Color Top Strip */}
              <div className={`h-2 w-full ${row.sheetColor.topStripClass}`} />

              {/* Distinct Tinted Section Header */}
              <div
                className={`flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 sm:py-3.5 ${
                  isCollapsed ? '' : 'border-b border-slate-200/80 dark:border-slate-800'
                } ${row.sheetColor.headerBgClass}`}
              >
                <button
                  type="button"
                  onClick={() => toggleRowCollapsed(row.id)}
                  aria-expanded={!isCollapsed}
                  className="flex flex-1 items-center gap-2.5 text-right"
                >
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-black/10 dark:ring-white/20 ${row.sheetColor.swatchClass}`}
                  />
                  <h3
                    id={`row-heading-${row.id}`}
                    className={`text-base font-bold leading-snug ${row.sheetColor.accentTextClass}`}
                  >
                    {row.title}
                  </h3>
                  <span className="no-print text-slate-400 dark:text-slate-500">
                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronUp className="h-4 w-4" />
                    )}
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2.5 sm:justify-end">
                  <span className="tabular-nums text-xs font-semibold">
                    {rowDefects > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-red-100/90 px-2 py-0.5 text-red-800 dark:bg-red-950/80 dark:text-red-300">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {toPersianDigits(rowDefects)} مورد دارای نقص
                      </span>
                    ) : allRowDone ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/90 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        کامل
                      </span>
                    ) : (
                      <span className="rounded-md bg-white/75 px-2 py-0.5 text-slate-600 dark:bg-slate-900/75 dark:text-slate-300">
                        {toPersianDigits(rowCompleted + rowDefects)} از{' '}
                        {toPersianDigits(row.items.length)} ارزیابی‌شده
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCompleteRow(row.id)}
                    className="no-print rounded-lg border border-slate-300/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300 whitespace-nowrap"
                  >
                    تکمیل این بخش
                  </button>
                </div>
              </div>

              {/* Distinct Items & Unified Segmented 2-Option Selectors */}
              {!isCollapsed && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {row.items.map((item) => {
                    const val = evaluations[item.id] ?? null;
                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                          val === 'defect'
                            ? 'bg-red-50/45 dark:bg-red-950/25'
                            : val === 'complete'
                            ? 'bg-emerald-50/25 dark:bg-emerald-950/20'
                            : 'even:bg-slate-50/40 dark:even:bg-slate-800/25'
                        }`}
                      >
                        <span className="text-sm leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>

                        <div
                          role="group"
                          aria-label={`${row.title} - ${item.label}`}
                          className="inline-flex w-full shrink-0 gap-1 rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-slate-700/80 dark:bg-slate-800/90 sm:w-auto"
                        >
                          <button
                            type="button"
                            aria-pressed={val === 'complete'}
                            onClick={() => handleSetItem(item.id, 'complete')}
                            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all sm:flex-initial whitespace-nowrap ${
                              val === 'complete'
                                ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-600'
                                : 'text-slate-600 hover:bg-white hover:text-emerald-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-emerald-300'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" />
                            بله / کامل
                          </button>

                          <button
                            type="button"
                            aria-pressed={val === 'defect'}
                            onClick={() => handleSetItem(item.id, 'defect')}
                            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all sm:flex-initial whitespace-nowrap ${
                              val === 'defect'
                                ? 'bg-red-600 text-white shadow-xs dark:bg-red-600'
                                : 'text-slate-600 hover:bg-white hover:text-red-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-red-300'
                            }`}
                          >
                            <XCircle className="h-3.5 w-3.5 shrink-0" />
                            خیر / دارای نقص
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom Save Bar with Defective Sections Overview */}
      <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900">
        {stats.defectiveRowSummaries.length > 0 && (
          <div className="rounded-lg border border-red-200/80 bg-red-50/60 px-3.5 py-2.5 text-xs text-red-900 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-200">
            <span className="font-bold">برگه‌های دارای نقص پیش از ذخیره: </span>
            <span className="leading-relaxed">
              {stats.defectiveRowSummaries
                .map(
                  (d) => `${d.title} (${toPersianDigits(d.count)} مورد)`
                )
                .join(' · ')}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="tabular-nums text-sm text-slate-600 dark:text-slate-300">
            {stats.defectCount === 0 && stats.evaluatedCount > 0 ? (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                پرونده در {toPersianDigits(stats.evaluatedCount)} آیتم بررسی‌شده بدون نقص است.
              </span>
            ) : stats.defectCount > 0 ? (
              <span className="font-semibold text-red-700 dark:text-red-400">
                مجموعاً {toPersianDigits(stats.defectCount)} نقص در{' '}
                {toPersianDigits(stats.defectiveRows)} بخش ثبت شده است.
              </span>
            ) : (
              <span>پس از تکمیل آیتم‌های چک لیست، پرونده را ذخیره کنید.</span>
            )}
          </div>

          <div className="no-print flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Printer className="h-4 w-4" />
              چاپ / PDF
            </button>

            <button
              type="button"
              onClick={(e) => handleSubmit(e, true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-teal-700 bg-white px-5 py-2.5 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50 dark:border-teal-600 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-teal-950/60 whitespace-nowrap"
            >
              <FilePlus2 className="h-4 w-4" />
              ذخیره و ثبت پرونده جدید
            </button>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              {editingRecord ? 'ذخیره تغییرات پرونده' : 'ذخیره پرونده'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
