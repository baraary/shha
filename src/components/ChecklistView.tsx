import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCheck,
  ClipboardCheck,
  FilePlus2,
  RotateCcw,
  Save,
  XCircle,
} from 'lucide-react';
import {
  CHECKLIST_ROWS,
  TOTAL_CHECKLIST_ITEMS,
  WARDS,
} from '../data/checklistSchema';
import type { AuditRecord, ItemEvaluation, Physician } from '../types/audit';
import {
  getTodayJalali,
  jalaliStringToISO,
  toPersianDigits,
} from '../utils/jalali';
import { JalaliDatePicker } from './JalaliDatePicker';
import { SearchableCombobox } from './SearchableCombobox';

interface ChecklistViewProps {
  editingRecord: AuditRecord | null;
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
    setErrors({});
  }

  const wardOptions = useMemo(
    () => WARDS.map((w) => ({ value: w, label: w })),
    []
  );

  const physicianOptions = useMemo(
    () =>
      physicians.map((doc) => ({
        value: doc.name,
        label: doc.name,
        sublabel: [
          doc.specialty ? `تخصص: ${doc.specialty}` : null,
          doc.medicalCode ? `نظام پزشکی: ${toPersianDigits(doc.medicalCode)}` : null,
        ]
          .filter(Boolean)
          .join(' · '),
      })),
    [physicians]
  );

  const stats = useMemo(() => {
    let evaluatedCount = 0;
    let completeCount = 0;
    let defectCount = 0;
    let defectiveRows = 0;

    for (const row of CHECKLIST_ROWS) {
      let rowHasDefect = false;
      for (const item of row.items) {
        const val = evaluations[item.id];
        if (val === 'complete') {
          evaluatedCount += 1;
          completeCount += 1;
        } else if (val === 'defect') {
          evaluatedCount += 1;
          defectCount += 1;
          rowHasDefect = true;
        }
      }
      if (rowHasDefect) defectiveRows += 1;
    }

    return { evaluatedCount, completeCount, defectCount, defectiveRows };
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
        'تاریخ ترخیص معتبر (مثال: 1405/09/18) وارد کنید.';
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
      serialNumber: serialNumber.trim(),
      dischargeDateJalali: dischargeDateJalali.trim(),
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
      {/* Page Title */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {editingRecord
              ? `ویرایش چک لیست پرونده: ${editingRecord.patientName}`
              : 'چک لیست ارزیابی کمی پرونده‌های پزشکی'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            ارزیابی کمی برگه‌های پرونده بر اساس ترتیب چیدمان و رنگ‌بندی استاندارد مدارک پزشکی ایران
          </p>
        </div>
        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="h-4 w-4" />
            انصراف و ثبت پرونده جدید
          </button>
        )}
      </div>

      {saveFeedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950"
        >
          <span className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            {saveFeedback}
          </span>
          <button
            type="button"
            onClick={() => setSaveFeedback(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            بستن
          </button>
        </div>
      )}

      {/* Primary Required Patient & Admission Header */}
      <section
        aria-label="مشخصات پایه بیمار و بستری"
        className="relative z-20 rounded-xl border border-slate-200 bg-white"
      >
        <div className="h-1.5 w-full rounded-t-xl bg-teal-700" />
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">
              مشخصات پرونده بیمار
            </h2>
            <span className="text-xs text-slate-500">
              تمامی فیلدهای ستاره‌دار الزامی هستند
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {/* 1. نام و نام خانوادگی بیمار */}
            <div>
              <label
                htmlFor="patient-name-input"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                نام و نام خانوادگی بیمار:
                <span className="mr-1 text-red-600" aria-hidden="true">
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
                className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                  errors.patientName
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                }`}
              />
              {errors.patientName && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.patientName}
                </p>
              )}
            </div>

            {/* 2. شماره سریال (اجباری) */}
            <div>
              <label
                htmlFor="serial-number-input"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                شماره سریال:
                <span className="mr-1 text-red-600" aria-hidden="true">
                  *
                </span>
              </label>
              <input
                id="serial-number-input"
                type="text"
                required
                inputMode="numeric"
                value={serialNumber}
                onChange={(e) => {
                  setSerialNumber(e.target.value);
                  if (errors.serialNumber) {
                    setErrors((p) => ({ ...p, serialNumber: undefined }));
                  }
                }}
                placeholder="مثال: ۴۰۵۸۸۲۱"
                className={`tabular-nums min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                  errors.serialNumber
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15'
                }`}
              />
              {errors.serialNumber && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  {errors.serialNumber}
                </p>
              )}
            </div>

            {/* 3. تاریخ ترخیص */}
            <JalaliDatePicker
              id="discharge-date-input"
              label="تاریخ ترخیص"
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

            {/* 4. بخش بستری */}
            <SearchableCombobox
              id="ward-combobox"
              label="بخش بستری"
              placeholder="انتخاب یا جستجوی بخش..."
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

            {/* 5. پزشک معالج */}
            <SearchableCombobox
              id="physician-combobox"
              label="پزشک معالج"
              placeholder="انتخاب یا جستجوی پزشک..."
              searchPlaceholder="تایپ نام پزشک یا تخصص..."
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
      </section>

      {/* Sticky Checklist Progress & Quick Controls Toolbar */}
      <div className="sticky top-0 z-20 -mx-4 bg-slate-50 px-4 py-1.5 sm:-mx-6 sm:px-6 md:top-[63px]">
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3">
          <div className="tabular-nums flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-slate-600 sm:justify-start sm:text-sm">
            <span>
              ارزیابی:{' '}
              <strong className="font-bold text-slate-900">
                {toPersianDigits(stats.evaluatedCount)}
              </strong>
              <span className="text-slate-400">/</span>
              {toPersianDigits(TOTAL_CHECKLIST_ITEMS)}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              کامل:{' '}
              <strong className="font-bold text-emerald-700">
                {toPersianDigits(stats.completeCount)}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              نقص:{' '}
              <strong className="font-bold text-red-700">
                {toPersianDigits(stats.defectCount)}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              بخش ناقص:{' '}
              <strong className="font-bold text-slate-900">
                {toPersianDigits(stats.defectiveRows)}
              </strong>
              <span className="text-slate-400">/</span>
              {toPersianDigits(CHECKLIST_ROWS.length)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              onClick={handleFillRemainingComplete}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 transition-colors hover:bg-teal-100 sm:px-3.5 sm:text-xs whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5 shrink-0" />
              <span>تکمیل باقیمانده (بله/کامل)</span>
            </button>
            <button
              type="button"
              onClick={handleClearEvaluations}
              className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 sm:px-3 sm:text-xs whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>پاک کردن گزینه‌ها</span>
            </button>
          </div>
        </div>
      </div>

      {/* 15 Color-Coded Checklist Sections (Iranian Medical Record Standard Colors, No Row Numbers) */}
      <div className="space-y-4">
        {CHECKLIST_ROWS.map((row) => {
          const rowDefects = row.items.filter(
            (i) => evaluations[i.id] === 'defect'
          ).length;
          const rowCompleted = row.items.filter(
            (i) => evaluations[i.id] === 'complete'
          ).length;
          const allRowDone = rowCompleted === row.items.length;

          return (
            <section
              key={row.id}
              aria-labelledby={`row-heading-${row.id}`}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
            >
              {/* Iranian MOH Standard Sheet Color Top Strip */}
              <div className={`h-1.5 w-full ${row.sheetColor.topStripClass}`} />

              {/* Distinct Tinted Section Header */}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 ${row.sheetColor.headerBgClass}`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 rounded-sm ring-1 ring-black/10 ${row.sheetColor.swatchClass}`}
                  />
                  <h3
                    id={`row-heading-${row.id}`}
                    className={`text-base font-bold ${row.sheetColor.accentTextClass}`}
                  >
                    {row.title}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <span className="tabular-nums text-xs font-semibold">
                    {rowDefects > 0 ? (
                      <span className="inline-flex items-center gap-1 text-red-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {toPersianDigits(rowDefects)} مورد دارای نقص
                      </span>
                    ) : allRowDone ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        کامل
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        {toPersianDigits(rowCompleted + rowDefects)} از{' '}
                        {toPersianDigits(row.items.length)} ارزیابی‌شده
                      </span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleCompleteRow(row.id)}
                    className="rounded-lg border border-slate-300/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 whitespace-nowrap"
                  >
                    تکمیل این بخش
                  </button>
                </div>
              </div>

              {/* Distinct Items & High-Contrast 2-Option Selectors */}
              <div className="divide-y divide-slate-100">
                {row.items.map((item) => {
                  const val = evaluations[item.id] ?? null;
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col gap-3 px-5 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                        val === 'defect'
                          ? 'bg-red-50/45'
                          : val === 'complete'
                          ? 'bg-emerald-50/25'
                          : 'even:bg-slate-50/40'
                      }`}
                    >
                      <span className="text-sm leading-relaxed font-medium text-slate-800">
                        {item.label}
                      </span>

                      <div
                        role="group"
                        aria-label={`${row.title} - ${item.label}`}
                        className="flex shrink-0 items-center gap-2.5"
                      >
                        <button
                          type="button"
                          aria-pressed={val === 'complete'}
                          onClick={() => handleSetItem(item.id, 'complete')}
                          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-all sm:flex-initial whitespace-nowrap ${
                            val === 'complete'
                              ? 'border-emerald-700 bg-emerald-600 text-white shadow-xs'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800'
                          }`}
                        >
                          <Check className="h-4 w-4 shrink-0" />
                          بله / کامل
                        </button>

                        <button
                          type="button"
                          aria-pressed={val === 'defect'}
                          onClick={() => handleSetItem(item.id, 'defect')}
                          className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-all sm:flex-initial whitespace-nowrap ${
                            val === 'defect'
                              ? 'border-red-700 bg-red-600 text-white shadow-xs'
                              : 'border-slate-300 bg-white text-slate-700 hover:border-red-400 hover:bg-red-50 hover:text-red-800'
                          }`}
                        >
                          <XCircle className="h-4 w-4 shrink-0" />
                          خیر / دارای نقص
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Save Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="tabular-nums text-sm text-slate-600">
          {stats.defectCount === 0 && stats.evaluatedCount > 0 ? (
            <span className="font-semibold text-emerald-700">
              پرونده در {toPersianDigits(stats.evaluatedCount)} آیتم بررسی‌شده بدون نقص است.
            </span>
          ) : stats.defectCount > 0 ? (
            <span className="font-semibold text-red-700">
              مجموعاً {toPersianDigits(stats.defectCount)} نقص در{' '}
              {toPersianDigits(stats.defectiveRows)} بخش ثبت شده است.
            </span>
          ) : (
            <span>پس از تکمیل آیتم‌های چک لیست، پرونده را ذخیره کنید.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={(e) => handleSubmit(e, true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-teal-700 bg-white px-5 py-2.5 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-50 whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" />
            ذخیره و ثبت پرونده جدید
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            {editingRecord ? 'ذخیره تغییرات پرونده' : 'ذخیره پرونده'}
          </button>
        </div>
      </div>
    </form>
  );
};
