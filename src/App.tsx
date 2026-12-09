import { useEffect, useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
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

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('checklist');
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

  const navItems: { id: AppTab; label: string }[] = [
    { id: 'checklist', label: 'ثبت چک‌لیست' },
    {
      id: 'records',
      label: `پرونده‌ها (${toPersianDigits(activeRecordsCount)})`,
    },
    { id: 'analytics', label: 'گزارش تحلیلی' },
    { id: 'sync', label: 'پزشکان و همگام‌سازی' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="relative z-30 border-b border-slate-200 bg-white/95 backdrop-blur md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg"
          >
            ممیزی پرونده پزشکی
          </button>

          {/* Zone 2: Desktop concise single-line nav links */}
          <nav
            aria-label="منوی اصلی سامانه"
            className="hidden items-center gap-6 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`tabular-nums relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'font-bold text-teal-800'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-teal-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleStartNewRecord}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-4 w-4" />
              پرونده جدید
            </button>
          </div>
        </div>

        {/* Mobile 4-tab bar without clipping */}
        <nav
          aria-label="منوی موبایل سامانه"
          className="grid grid-cols-4 gap-1 border-t border-slate-100 px-2 py-1.5 md:hidden"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const shortLabel =
              item.id === 'sync' ? 'پزشکان و گیت‌هاب' : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`tabular-nums truncate rounded-md px-1.5 py-2 text-center text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-teal-50 font-bold text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {shortLabel}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {!isLoaded ? (
          <div className="space-y-4">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
            <div className="h-64 animate-pulse rounded-xl bg-slate-200" />
          </div>
        ) : (
          <>
            {activeTab === 'checklist' && (
              <ChecklistView
                editingRecord={editingRecord}
                physicians={physicians}
                onQuickAddPhysician={handleQuickAddPhysician}
                onSaveRecord={handleSaveRecord}
                onCancelEdit={() => setEditingRecord(null)}
              />
            )}

            {activeTab === 'records' && (
              <RecordsListView
                records={records}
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

      <footer className="no-print border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <span>
            سامانه ارزیابی کمی پرونده‌های پزشکی بیمارستان · ذخیره‌سازی آفلاین در حافظه دستگاه
          </span>
          <PWAInstallButton variant="compact" />
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
