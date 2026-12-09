import React, { useEffect, useId, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  JALALI_MONTH_NAMES,
  JALALI_WEEKDAYS_SHORT,
  formatJalaliParts,
  getJalaliFirstWeekdaySaturday0,
  getJalaliMonthLength,
  getTodayJalali,
  normalizeDigits,
  parseJalaliString,
  toPersianDigits,
} from '../utils/jalali';

interface JalaliDatePickerProps {
  id?: string;
  label: string;
  value: string; // YYYY/MM/DD
  onChange: (jalaliDate: string) => void;
  required?: boolean;
  error?: string;
  labelIcon?: React.ReactNode;
}

export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  id,
  label,
  value,
  onChange,
  required,
  error,
  labelIcon,
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const todayParsed = parseJalaliString(getTodayJalali()) ?? {
    jy: 1405,
    jm: 9,
    jd: 18,
  };
  const parsedValue = parseJalaliString(value);

  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsedValue?.jy ?? todayParsed.jy);
  const [viewMonth, setViewMonth] = useState(parsedValue?.jm ?? todayParsed.jm);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = parseJalaliString(value);
    if (p) {
      setViewYear(p.jy);
      setViewMonth(p.jm);
    }
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
  const startOffset = getJalaliFirstWeekdaySaturday0(viewYear, viewMonth);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${isOpen ? 'z-30' : ''}`}>
      <label
        htmlFor={inputId}
        className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-200"
      >
        {labelIcon && (
          <span className="text-teal-700 dark:text-teal-400" aria-hidden="true">
            {labelIcon}
          </span>
        )}
        <span>{label}</span>
        {required && (
          <span className="text-red-600 dark:text-red-400" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <div className="relative flex items-center">
        <input
          id={inputId}
          type="text"
          dir="ltr"
          inputMode="numeric"
          placeholder="۱۴۰۵/۰۹/۱۸"
          value={toPersianDigits(value)}
          onChange={(e) => onChange(normalizeDigits(e.target.value))}
          className={`tabular-nums min-h-[44px] w-full rounded-lg border bg-white py-2 pr-3.5 pl-11 text-left text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 ${
            error
              ? 'border-red-400 focus:border-red-500 dark:border-red-500/80'
              : 'border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15 dark:border-slate-700 dark:focus:border-teal-500'
          }`}
        />
        <button
          type="button"
          aria-label={`باز کردن تقویم ${label}`}
          onClick={() => setIsOpen((o) => !o)}
          className="absolute left-1.5 flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-teal-400"
        >
          <Calendar className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50">
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              aria-label="ماه قبل"
              onClick={handlePrevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
              {JALALI_MONTH_NAMES[viewMonth - 1]} {toPersianDigits(viewYear)}
            </div>
            <button
              type="button"
              aria-label="ماه بعد"
              onClick={handleNextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {JALALI_WEEKDAYS_SHORT.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isSelected =
                parsedValue?.jy === viewYear &&
                parsedValue?.jm === viewMonth &&
                parsedValue?.jd === day;
              const isToday =
                todayParsed.jy === viewYear &&
                todayParsed.jm === viewMonth &&
                todayParsed.jd === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    onChange(formatJalaliParts(viewYear, viewMonth, day));
                    setIsOpen(false);
                  }}
                  className={`tabular-nums flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-teal-700 font-semibold text-white dark:bg-teal-600'
                      : isToday
                      ? 'border border-teal-600 text-teal-800 hover:bg-teal-50 dark:border-teal-500 dark:text-teal-300 dark:hover:bg-teal-950/60'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {toPersianDigits(day)}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onChange(getTodayJalali());
                setIsOpen(false);
              }}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/60"
            >
              انتخاب امروز
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-md px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
