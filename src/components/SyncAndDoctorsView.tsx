import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GitBranch,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AuditRecord,
  GitHubSyncConfig,
  Physician,
  SyncBundle,
} from '../types/audit';
import { normalizeSearchText } from '../utils/analytics';
import {
  buildPhysiciansFromExcelRows,
  downloadPhysicianTemplateExcel,
  exportAuditsToExcel,
  parsePhysiciansSpreadsheet,
  type ParsedExcelResult,
} from '../utils/excel';
import { syncWithGitHub } from '../utils/githubSync';
import { toPersianDigits } from '../utils/jalali';
import { mergePhysicians, mergeRecords } from '../utils/sync';
import { PWAInstallButton } from './PWAStatusBanner';

interface SyncAndDoctorsViewProps {
  physicians: Physician[];
  records: AuditRecord[];
  githubConfig: GitHubSyncConfig;
  onUpdatePhysicians: (physicians: Physician[]) => void;
  onApplySyncData: (
    records: AuditRecord[],
    physicians: Physician[],
    config: GitHubSyncConfig
  ) => void;
  onUpdateGithubConfig: (config: GitHubSyncConfig) => void;
}

export const SyncAndDoctorsView: React.FC<SyncAndDoctorsViewProps> = ({
  physicians,
  records,
  githubConfig,
  onUpdatePhysicians,
  onApplySyncData,
  onUpdateGithubConfig,
}) => {
  // Physician management states
  const [docSearch, setDocSearch] = useState('');
  const [newDocName, setNewDocName] = useState('');
  const [newDocSpecialty, setNewDocSpecialty] = useState('');
  const [newDocCode, setNewDocCode] = useState('');

  // Excel import states
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [parsedExcel, setParsedExcel] = useState<ParsedExcelResult | null>(null);
  const [nameColIdx, setNameColIdx] = useState(0);
  const [specColIdx, setSpecColIdx] = useState(-1);
  const [codeColIdx, setCodeColIdx] = useState(-1);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [excelStatus, setExcelStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // GitHub Sync states
  const [localConfig, setLocalConfig] = useState<GitHubSyncConfig>(githubConfig);
  const [showToken, setShowToken] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // JSON Backup states
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const filteredPhysicians = useMemo(() => {
    const q = normalizeSearchText(docSearch);
    if (!q) return physicians;
    return physicians.filter((p) =>
      normalizeSearchText(`${p.name} ${p.specialty ?? ''} ${p.medicalCode ?? ''}`).includes(q)
    );
  }, [physicians, docSearch]);

  const handleAddPhysician = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDocName.trim();
    if (!trimmed) return;
    const newDoc: Physician = {
      id: `doc-${Date.now()}`,
      name: trimmed,
      specialty: newDocSpecialty.trim() || undefined,
      medicalCode: newDocCode.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    onUpdatePhysicians(mergePhysicians(physicians, [newDoc]));
    setNewDocName('');
    setNewDocSpecialty('');
    setNewDocCode('');
  };

  const handleDeletePhysician = (id: string) => {
    onUpdatePhysicians(physicians.filter((p) => p.id !== id));
  };

  const handleExcelFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setExcelStatus(null);
    try {
      const parsed = await parsePhysiciansSpreadsheet(file);
      setParsedExcel(parsed);
      setNameColIdx(parsed.suggestedNameColIndex);
      setSpecColIdx(parsed.suggestedSpecialtyColIndex);
      setCodeColIdx(parsed.suggestedCodeColIndex);
    } catch (err) {
      setExcelStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'خطا در خواندن فایل اکسل پزشکان',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmExcelImport = () => {
    if (!parsedExcel) return;
    const imported = buildPhysiciansFromExcelRows(
      parsedExcel.rows,
      nameColIdx,
      specColIdx,
      codeColIdx
    );
    if (imported.length === 0) {
      setExcelStatus({
        type: 'error',
        message: 'هیچ نام معتبری در ستون انتخاب‌شده یافت نشد.',
      });
      return;
    }
    const nextList =
      importMode === 'replace'
        ? mergePhysicians([], imported)
        : mergePhysicians(physicians, imported);
    onUpdatePhysicians(nextList);
    setParsedExcel(null);
    setExcelStatus({
      type: 'success',
      message: `${toPersianDigits(
        imported.length
      )} پزشک با موفقیت از فایل اکسل وارد شد (مجموع فعلی: ${toPersianDigits(
        nextList.length
      )} پزشک).`,
    });
  };

  const handleSaveConfig = () => {
    onUpdateGithubConfig(localConfig);
    setSyncMessage({
      type: 'success',
      text: 'تنظیمات گیت‌هاب در حافظه امن این دستگاه ذخیره شد.',
    });
  };

  const handleGitHubSync = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    onUpdateGithubConfig(localConfig);
    try {
      const result = await syncWithGitHub(localConfig, records, physicians);
      setLocalConfig(result.updatedConfig);
      onApplySyncData(result.records, result.physicians, result.updatedConfig);
      setSyncMessage({
        type: 'success',
        text: result.message,
      });
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'خطا در برقراری ارتباط با گیت‌هاب',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDownloadJsonBackup = () => {
    const bundle: SyncBundle = {
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
      physicians,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospital-audit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonBackup = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SyncBundle>;
      const mergedRecs = mergeRecords(
        records,
        Array.isArray(parsed.records) ? parsed.records : []
      );
      const mergedDocs = mergePhysicians(
        physicians,
        Array.isArray(parsed.physicians) ? parsed.physicians : []
      );
      onApplySyncData(mergedRecs, mergedDocs, localConfig);
      setBackupMessage(
        `فایل پشتیبان با موفقیت ادغام شد (${toPersianDigits(
          mergedRecs.length
        )} پرونده و ${toPersianDigits(mergedDocs.length)} پزشک).`
      );
    } catch {
      setBackupMessage('فایل پشتیبان JSON معتبر نیست.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
          مدیریت پزشکان، اکسل و همگام‌سازی گیت‌هاب
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          ورود لیست پزشکان بیمارستان از فایل اکسل و همگام‌سازی آفلاین/آنلاین داده‌ها بین چند گوشی با توکن گیت‌هاب
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Physicians Directory + Excel Import */}
        <section
          aria-label="مدیریت و ورود اکسل پزشکان"
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                فهرست پزشکان معالج ({toPersianDigits(physicians.length)} نفر)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                این لیست در جستجوی «پزشک معالج» هنگام ثبت چک‌لیست نمایش داده می‌شود.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadPhysicianTemplateExcel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              فایل نمونه اکسل
            </button>
          </div>

          {/* Excel Upload Trigger */}
          <div className="rounded-xl border border-dashed border-teal-300 bg-teal-50/40 p-4 dark:border-teal-700/60 dark:bg-teal-950/25">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  ورود گروهی پزشکان از فایل اکسل (.xlsx / .xls / .csv)
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  پردازش کاملاً آفلاین در مرورگر بدون نیاز به اینترنت
                </p>
              </div>
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleExcelFileSelect}
                className="hidden"
                aria-label="انتخاب فایل اکسل پزشکان"
              />
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4" />
                انتخاب فایل اکسل
              </button>
            </div>

            {parsedExcel && (
              <div className="mt-4 space-y-3 border-t border-teal-200/70 pt-3 dark:border-teal-800/70">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ستون نام پزشک
                    </label>
                    <select
                      value={nameColIdx}
                      onChange={(e) => setNameColIdx(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {parsedExcel.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `ستون ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ستون تخصص (اختیاری)
                    </label>
                    <select
                      value={specColIdx}
                      onChange={(e) => setSpecColIdx(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={-1}>ندارد</option>
                      {parsedExcel.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `ستون ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      ستون کد نظام پزشکی (اختیاری)
                    </label>
                    <select
                      value={codeColIdx}
                      onChange={(e) => setCodeColIdx(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={-1}>ندارد</option>
                      {parsedExcel.headers.map((h, i) => (
                        <option key={i} value={i}>
                          {h || `ستون ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="importMode"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                      />
                      افزودن به لیست فعلی
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="importMode"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                      />
                      جایگزینی کامل لیست
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setParsedExcel(null)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmExcelImport}
                      className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                    >
                      تایید ورود ({toPersianDigits(parsedExcel.rows.length)} ردیف)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {excelStatus && (
              <p
                className={`mt-3 text-xs font-medium ${
                  excelStatus.type === 'success'
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {excelStatus.message}
              </p>
            )}
          </div>

          {/* Manual Add Physician */}
          <form
            onSubmit={handleAddPhysician}
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              type="text"
              value={newDocName}
              onChange={(e) => setNewDocName(e.target.value)}
              placeholder="نام پزشک (مثال: دکتر سهراب مرادی)"
              aria-label="نام پزشک جدید"
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 sm:col-span-5"
            />
            <input
              type="text"
              value={newDocSpecialty}
              onChange={(e) => setNewDocSpecialty(e.target.value)}
              placeholder="تخصص"
              aria-label="تخصص پزشک جدید"
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 sm:col-span-3"
            />
            <input
              type="text"
              value={newDocCode}
              onChange={(e) => setNewDocCode(e.target.value)}
              placeholder="کد نظام"
              aria-label="کد نظام پزشکی"
              className="tabular-nums min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 sm:col-span-2"
            />
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 sm:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              افزودن
            </button>
          </form>

          {/* Physician Search & List */}
          <div className="relative">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={docSearch}
              onChange={(e) => setDocSearch(e.target.value)}
              placeholder="جستجو در فهرست پزشکان..."
              aria-label="جستجو در فهرست پزشکان"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500 dark:focus:bg-slate-900"
            />
          </div>

          <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {filteredPhysicians.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                    {doc.name}
                  </div>
                  {(doc.specialty || doc.medicalCode) && (
                    <div className="tabular-nums mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {[
                        doc.specialty,
                        doc.medicalCode
                          ? `نظام پزشکی ${toPersianDigits(doc.medicalCode)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePhysician(doc.id)}
                  aria-label={`حذف ${doc.name}`}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Right Column: GitHub Sync + Offline Backup & PWA */}
        <div className="space-y-6 lg:col-span-6">
          <section
            aria-label="همگام‌سازی بین چند گوشی با توکن گیت‌هاب"
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
                  <GitBranch className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  همگام‌سازی داده‌ها با توکن گیت‌هاب
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  مشاهده و ادغام پرونده‌های ثبت‌شده روی چند گوشی بدون نیاز به سرور میانی
                </p>
              </div>
              {localConfig.lastSyncedAt && (
                <span className="tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  آخرین همگام‌سازی:{' '}
                  {new Date(localConfig.lastSyncedAt).toLocaleTimeString('fa-IR')}
                </span>
              )}
            </div>

            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() =>
                  setLocalConfig((c) => ({ ...c, mode: 'gist' }))
                }
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                  localConfig.mode === 'gist'
                    ? 'bg-white text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                GitHub Gist خصوصی (ساده‌تر)
              </button>
              <button
                type="button"
                onClick={() =>
                  setLocalConfig((c) => ({ ...c, mode: 'repo' }))
                }
                className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                  localConfig.mode === 'repo'
                    ? 'bg-white text-teal-800 shadow-sm dark:bg-slate-900 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                مخزن گیت‌هاب (Repository)
              </button>
            </div>

            <div>
              <label
                htmlFor="github-pat-input"
                className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                توکن دسترسی گیت‌هاب (Personal Access Token)
              </label>
              <div className="relative flex items-center">
                <input
                  id="github-pat-input"
                  type={showToken ? 'text' : 'password'}
                  dir="ltr"
                  value={localConfig.token}
                  onChange={(e) =>
                    setLocalConfig((c) => ({ ...c, token: e.target.value }))
                  }
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-10 text-left text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((s) => !s)}
                  aria-label={showToken ? 'مخفی کردن توکن' : 'نمایش توکن'}
                  className="absolute left-2 rounded p-1 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                >
                  {showToken ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {localConfig.mode === 'gist' ? (
              <div>
                <label
                  htmlFor="github-gist-id"
                  className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  شناسه Gist (اختیاری — اگر خالی باشد در اولین همگام‌سازی خودکار ساخته می‌شود)
                </label>
                <input
                  id="github-gist-id"
                  type="text"
                  dir="ltr"
                  value={localConfig.gistId}
                  onChange={(e) =>
                    setLocalConfig((c) => ({ ...c, gistId: e.target.value }))
                  }
                  placeholder="a1b2c3d4e5f67890..."
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  برای همگام‌سازی روی گوشی دوم، شناسه Gist ساخته‌شده روی گوشی اول را اینجا وارد کنید.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    نام کاربری یا سازمان (Owner)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={localConfig.owner}
                    onChange={(e) =>
                      setLocalConfig((c) => ({ ...c, owner: e.target.value }))
                    }
                    placeholder="username"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    نام مخزن (Repository)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={localConfig.repo}
                    onChange={(e) =>
                      setLocalConfig((c) => ({ ...c, repo: e.target.value }))
                    }
                    placeholder="hospital-audit"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    شاخه (Branch)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={localConfig.branch}
                    onChange={(e) =>
                      setLocalConfig((c) => ({ ...c, branch: e.target.value }))
                    }
                    placeholder="main"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    مسیر فایل ذخیره در مخزن
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={localConfig.filePath}
                    onChange={(e) =>
                      setLocalConfig((c) => ({ ...c, filePath: e.target.value }))
                    }
                    placeholder="data/hospital-audits.json"
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSaveConfig}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                ذخیره تنظیمات روی دستگاه
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void handleGitHubSync()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                />
                {isSyncing ? 'در حال همگام‌سازی...' : 'همگام‌سازی با گیت‌هاب'}
              </button>
            </div>

            {syncMessage && (
              <div
                className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                  syncMessage.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800/70 dark:bg-red-950/40 dark:text-red-300'
                }`}
              >
                {syncMessage.text}
              </div>
            )}

            <div className="rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <strong className="block font-semibold text-slate-800 dark:text-slate-100">
                راهنمای اتصال چند گوشی:
              </strong>
              ۱. در گیت‌هاب یک توکن (PAT) با دسترسی <code>gist</code> (یا <code>repo</code> برای مخزن) بسازید.
              <br />
              ۲. روی گوشی اول دکمه «همگام‌سازی با گیت‌هاب» را بزنید تا شناسه Gist ساخته شود.
              <br />
              ۳. روی گوشی‌های دیگر همان توکن و شناسه Gist (یا نام مخزن) را وارد کنید تا تمامی پرونده‌ها و پزشکان به صورت هوشمند ادغام و همگام‌سازی شوند. توکن فقط در حافظه محلی گوشی ذخیره می‌شود.
            </div>
          </section>

          {/* Offline Backup & PWA Install */}
          <section
            aria-label="پشتیبان‌گیری آفلاین و نصب اپلیکیشن"
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-slate-100">
              پشتیبان‌گیری آفلاین و نصب روی گوشی (PWA)
            </h2>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadJsonBackup}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-4 w-4" />
                دانلود پشتیبان کامل (JSON)
              </button>

              <input
                ref={jsonInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJsonBackup}
                className="hidden"
                aria-label="بازیابی فایل پشتیبان JSON"
              />
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-4 w-4" />
                بازیابی / ادغام فایل JSON
              </button>

              <button
                type="button"
                onClick={() => exportAuditsToExcel(records)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                خروجی اکسل کل پرونده‌ها
              </button>
            </div>

            {backupMessage && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {backupMessage}
              </p>
            )}

            <PWAInstallButton variant="card" />
          </section>
        </div>
      </div>
    </div>
  );
};
