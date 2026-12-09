import { useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  FilePlus2,
  FolderOpen,
  Moon,
  Sun,
  Users,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { BrandLogo } from './components/BrandLogo';
import { ChecklistView } from './components/ChecklistView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAStatusBanner';
import { RecordsListView } from './components/RecordsListView';
import { SyncAndDoctorsView } from './components/SyncAndDoctorsView';
import { INITIAL_PHYSICIANS } from './data/checklistSchema';
import type { AuditRecord, GitHubSyncConfig, Physician } from './types/audit';
import { toPersianDigits } from './utils/jalali';
import {
  loadInitialData,
  saveGitHubConfig,
  savePhysicians,
  saveRecords,
} from './utils/storage';
import { mergePhysicians } from './utils/sync';

type AppTab = 'checklist' | 'records' | 'analytics' | 'sync';
type AppTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'hospital_audit_theme';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('checklist');
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [records, setRecords] = useState<AuditRecord[]>([]);
  const [physicians, setPhysicians] = useState<Physician[]>(INITIAL_PHYSICIANS);
  const [githubConfig, setGithubConfig] = useState<GitHubSyncConfig>({
    mode: 'gist',
    token: '',
    owner: '',
    repo: '',
    branch: 'main',
    filePath: 'data/hospital-audits.json',
    gistId: '',
  });
  const [editingRecord, setEditingRecord] = useState<AuditRecord | null>(null);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0f172a' : '#0F766E');
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    loadInitialData().then((data) => {
      if (!active) return;
      setRecords(data.records);
      setPhysicians(data.physicians);
      setGithubConfig(data.githubConfig);
      setIsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeRecordsCount = records.filter((r) => !r.deletedAt).length;

  const handleSaveRecord = (saved: AuditRecord) => {
    setRecords((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      const next = exists
        ? prev.map((r) => (r.id === saved.id ? saved : r))
        : [saved, ...prev];
      void saveRecords(next);
      return next;
    });
    setEditingRecord(saved);
  };

  const handleDeleteRecord = (recordId: string) => {
    const now = new Date().toISOString();
    setRecords((prev) => {
      const next = prev.map((r) =>
        r.id === recordId ? { ...r, deletedAt: now, updatedAt: now } : r
      );
      void saveRecords(next);
      return next;
    });
    if (editingRecord?.id === recordId) {
      setEditingRecord(null);
    }
  };

  const handleQuickAddPhysician = (name: string): Physician => {
    const newDoc: Physician = {
      id: `doc-${Date.now()}`,
      name: name.trim(),
      updatedAt: new Date().toISOString(),
    };
    const merged = mergePhysicians(physicians, [newDoc]);
    setPhysicians(merged);
    void savePhysicians(merged);
    return merged.find((p) => p.name === newDoc.name) ?? newDoc;
  };

  const handleUpdatePhysicians = (next: Physician[]) => {
    setPhysicians(next);
    void savePhysicians(next);
  };

  const handleUpdateGithubConfig = (next: GitHubSyncConfig) => {
    setGithubConfig(next);
    void saveGitHubConfig(next);
  };

  const handleApplySyncData = (
    nextRecords: AuditRecord[],
    nextPhysicians: Physician[],
    nextConfig: GitHubSyncConfig
  ) => {
    setRecords(nextRecords);
    setPhysicians(nextPhysicians);
    setGithubConfig(nextConfig);
    void saveRecords(nextRecords);
    void savePhysicians(nextPhysicians);
    void saveGitHubConfig(nextConfig);
  };

  const handleStartNewRecord = () => {
    setEditingRecord(null);
    setActiveTab('checklist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditRecord = (rec: AuditRecord) => {
    setEditingRecord(rec);
    setActiveTab('checklist');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: {
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: typeof ClipboardCheck;
  }[] = [
    {
      id: 'checklist',
      label: 'ثبت چک‌لیست',
      mobileLabel: 'چک‌لیست',
      icon: ClipboardCheck,
    },
    {
      id: 'records',
      label: `پرونده‌ها (${toPersianDigits(activeRecordsCount)})`,
      mobileLabel: `پرونده‌ها (${toPersianDigits(activeRecordsCount)})`,
      icon: FolderOpen,
    },
    {
      id: 'analytics',
      label: 'گزارش تحلیلی',
      mobileLabel: 'گزارش',
      icon: BarChart3,
    },
    {
      id: 'sync',
      label: 'پزشکان و همگام‌سازی',
      mobileLabel: 'پزشکان و سینک',
      icon: Users,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="relative z-30 border-b border-slate-200/90 bg-white/95 shadow-2xs backdrop-blur transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900/95 md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-6 sm:px-6">
          {/* Zone 1: Brand logo & title */}
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className="inline-flex min-w-0 items-center gap-2.5 text-right whitespace-nowrap shrink-0"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 ring-1 ring-teal-200/80 dark:bg-teal-950/70 dark:ring-teal-800/70">
              <BrandLogo className="h-7 w-auto shrink-0 text-teal-800 dark:text-teal-300" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                ممیزی پرونده پزشکی
              </span>
              <span className="hidden text-[11px] font-normal text-slate-500 dark:text-slate-400 sm:block">
                سامانه ارزیابی کمی مدارک پزشکی
              </span>
            </span>
          </button>

          {/* Zone 2: Desktop concise single-line nav links with vector icons */}
          <nav
            aria-label="منوی اصلی سامانه"
            className="hidden items-center gap-1 rounded-xl bg-slate-100/85 p-1 dark:bg-slate-800/85 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`tabular-nums inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 lg:text-sm ${
                    isActive
                      ? 'bg-white font-bold text-teal-800 shadow-2xs ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-teal-300 dark:ring-slate-700'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
                      isActive ? 'scale-110' : ''
                    }`}
                  />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Switcher + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={
                theme === 'dark' ? 'تغییر به حالت روز' : 'تغییر به حالت شب'
              }
              title={theme === 'dark' ? 'حالت روز' : 'حالت شب'}
              className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-all duration-200 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 transition-transform duration-300 rotate-0" />
              ) : (
                <Moon className="h-4 w-4 transition-transform duration-300 rotate-0" />
              )}
            </button>

            <button
              type="button"
              onClick={handleStartNewRecord}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 sm:px-3.5 whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-4 w-4" />
              پرونده جدید
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {!isLoaded ? (
          <div className="space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
            <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        ) : (
          <>
            {activeTab === 'checklist' && (
              <ChecklistView
                editingRecord={editingRecord}
                records={records}
                physicians={physicians}
                onQuickAddPhysician={handleQuickAddPhysician}
                onSaveRecord={handleSaveRecord}
                onCancelEdit={() => setEditingRecord(null)}
              />
            )}

            {activeTab === 'records' && (
              <RecordsListView
                records={records}
                physicians={physicians}
                onEditRecord={handleEditRecord}
                onDeleteRecord={handleDeleteRecord}
                onNewRecord={handleStartNewRecord}
              />
            )}

            {activeTab === 'analytics' && (
              <AnalyticsView records={records} physicians={physicians} />
            )}

            {activeTab === 'sync' && (
              <SyncAndDoctorsView
                physicians={physicians}
                records={records}
                githubConfig={githubConfig}
                onUpdatePhysicians={handleUpdatePhysicians}
                onApplySyncData={handleApplySyncData}
                onUpdateGithubConfig={handleUpdateGithubConfig}
              />
            )}
          </>
        )}
      </main>

      <footer className="no-print border-t border-slate-200/90 bg-white pt-5 pb-24 transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900 md:py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-5 w-auto shrink-0 text-teal-700 dark:text-teal-400" />
            <span>
              سامانه ارزیابی کمی پرونده‌های پزشکی بیمارستان · ذخیره‌سازی آفلاین در حافظه دستگاه
            </span>
          </div>
          <PWAInstallButton variant="compact" />
        </div>
      </footer>

      {/* Mobile Floating Bottom Navigation Dock */}
      <nav
        aria-label="منوی شناور موبایل"
        className="no-print fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-200/90 bg-white/92 p-1.5 shadow-xl shadow-slate-900/12 backdrop-blur-md transition-colors duration-200 dark:border-slate-700/80 dark:bg-slate-900/92 dark:shadow-black/50 md:hidden"
      >
        <div className="grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-2 text-center transition-all duration-200 active:scale-95 ${
                  isActive
                    ? 'bg-teal-50/95 font-bold text-teal-800 shadow-2xs ring-1 ring-teal-200/80 dark:bg-teal-950/90 dark:text-teal-300 dark:ring-teal-800/80'
                    : 'font-medium text-slate-500 hover:bg-slate-100/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-200'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-0.5 rounded-full transition-all duration-200 ${
                    isActive
                      ? 'mb-0.5 w-6 bg-teal-600 dark:bg-teal-400'
                      : 'w-0 bg-transparent'
                  }`}
                />
                <Icon
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isActive
                      ? 'scale-110 -translate-y-0.5 text-teal-700 dark:text-teal-300'
                      : 'group-hover:scale-105'
                  }`}
                />
                <span className="tabular-nums w-full truncate text-[10px] leading-tight">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
