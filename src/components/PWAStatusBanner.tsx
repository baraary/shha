import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300">
          برنامه به صورت اپلیکیشن مستقل (PWA) روی این دستگاه نصب شده و آماده استفاده آفلاین است.
        </div>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        نصب اپلیکیشن (آفلاین)
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4 text-teal-700 dark:text-teal-400" />
          راهنمای نصب در آیفون
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="راهنمای نصب اپلیکیشن روی آیفون و آیپد"
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                نصب روی آیفون و آیپد (Safari)
              </h3>
              <ol className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <li>۱. در نوار پایین مرورگر Safari روی دکمه Share ضربه بزنید.</li>
                <li>۲. صفحه را به پایین بکشید و گزینه Add to Home Screen را انتخاب کنید.</li>
                <li>۳. گزینه Add را لمس کنید تا برنامه برای استفاده آفلاین نصب شود.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300">
        برای نصب روی گوشی یا دسکتاپ، از منوی مرورگر Chrome یا Edge گزینه «Install app / Add to Home screen» را انتخاب کنید. تمامی فایل‌های برنامه در حافظه کش آفلاین ذخیره می‌شوند.
      </div>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-3 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-md dark:border-amber-800/80 dark:bg-amber-950/90 dark:text-amber-200 md:bottom-4 md:left-4"
    >
      <WifiOff className="h-4 w-4 text-amber-700 dark:text-amber-400" />
      <span>حالت آفلاین — داده‌ها در حافظه داخلی دستگاه ذخیره می‌شوند</span>
    </div>
  );
};
