import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { normalizeSearchText } from '../utils/analytics';

export interface ComboboxOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface SearchableComboboxProps {
  id?: string;
  label: string;
  placeholder: string;
  searchPlaceholder?: string;
  value: string;
  options: ComboboxOption[];
  onChange: (value: string, option?: ComboboxOption) => void;
  allowAllOption?: ComboboxOption;
  onQuickAdd?: (query: string) => void;
  required?: boolean;
  error?: string;
  labelIcon?: React.ReactNode;
}

export const SearchableCombobox: React.FC<SearchableComboboxProps> = ({
  id,
  label,
  placeholder,
  searchPlaceholder = 'جستجو در حین تایپ...',
  value,
  options,
  onChange,
  allowAllOption,
  onQuickAdd,
  required,
  error,
  labelIcon,
}) => {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const listboxId = `${controlId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const allOptions = useMemo<ComboboxOption[]>(() => {
    return allowAllOption ? [allowAllOption, ...options] : options;
  }, [allowAllOption, options]);

  const filteredOptions = useMemo(() => {
    const normQuery = normalizeSearchText(query);
    if (!normQuery) return allOptions;
    return allOptions.filter((opt) => {
      const hay = normalizeSearchText(`${opt.label} ${opt.sublabel ?? ''}`);
      return hay.includes(normQuery);
    });
  }, [allOptions, query]);

  const selectedOption = useMemo(
    () => allOptions.find((opt) => opt.value === value || opt.label === value),
    [allOptions, value]
  );

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setHighlightedIndex(0);
      setTimeout(() => searchInputRef.current?.focus(), 10);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  const selectOption = (opt: ComboboxOption) => {
    onChange(opt.value, opt);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0 ? (prev + 1) % filteredOptions.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length > 0
          ? (prev - 1 + filteredOptions.length) % filteredOptions.length
          : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[highlightedIndex]) {
        selectOption(filteredOptions[highlightedIndex]);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${isOpen ? 'z-30' : ''}`}
      onKeyDown={handleKeyDown}
    >
      <label
        htmlFor={controlId}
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
        <button
          id={controlId}
          type="button"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-haspopup="listbox"
          onClick={() => setIsOpen((o) => !o)}
          className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border bg-white px-3.5 py-2 text-right text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:bg-slate-800/80 ${
            error
              ? 'border-red-400 text-slate-900 dark:border-red-500/80 dark:text-slate-100'
              : isOpen
              ? 'border-teal-600 ring-2 ring-teal-600/15 dark:border-teal-500'
              : 'border-slate-300 text-slate-900 hover:border-slate-400 dark:border-slate-700 dark:text-slate-100 dark:hover:border-slate-600'
          }`}
        >
          <span
            className={`truncate ${
              selectedOption
                ? 'font-medium text-slate-900 dark:text-slate-100'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-slate-400 dark:text-slate-500">
            {value && !allowAllOption && (
              <span
                role="button"
                tabIndex={-1}
                aria-label={`پاک کردن ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                }}
                className="rounded p-0.5 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-150 ${
                isOpen ? 'rotate-180 text-teal-700 dark:text-teal-400' : ''
              }`}
            />
          </span>
        </button>
      </div>

      {error && (
        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {isOpen && (
        <div className="absolute right-0 z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50">
          <div className="border-b border-slate-100 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-800/70">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder={searchPlaceholder}
                aria-label={`جستجو در ${label}`}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-500"
              />
            </div>
          </div>

          <ul
            id={listboxId}
            role="listbox"
            aria-label={label}
            className="max-h-60 overflow-y-auto py-1"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3.5 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
                موردی با عبارت «{query}» یافت نشد.
                {onQuickAdd && query.trim().length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      onQuickAdd(query.trim());
                      setIsOpen(false);
                    }}
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-300 dark:hover:bg-teal-900/70"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    افزودن «{query.trim()}» به لیست پزشکان
                  </button>
                )}
              </li>
            ) : (
              filteredOptions.map((opt, index) => {
                const isSelected =
                  opt.value === value || opt.label === value;
                const isHighlighted = index === highlightedIndex;
                return (
                  <li key={opt.value} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(index)}
                      onClick={() => selectOption(opt)}
                      className={`flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-right text-sm transition-colors ${
                        isSelected
                          ? 'bg-teal-50 font-semibold text-teal-900 dark:bg-teal-950/70 dark:text-teal-200'
                          : isHighlighted
                          ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{opt.label}</span>
                        {opt.sublabel && (
                          <span className="mt-0.5 block truncate text-xs font-normal text-slate-500 dark:text-slate-400">
                            {opt.sublabel}
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
