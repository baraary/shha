import type { ChecklistRowDef, Physician } from '../types/audit';

export const WARDS: readonly string[] = [
  'بخش ۱',
  'بخش ۲',
  'بخش ۳',
  'بخش ۴',
  'بخش ۵',
  'آی‌سی‌یو',
  'سی‌سی‌یو',
  'پست سی‌سی‌یو',
  'پست سی‌سی‌یو ستاره دار',
  'زایشگاه',
  'نوزادان',
  'اطفال',
  'ای‌سی‌یو قلب',
  'اورژانس',
];

export const CHECKLIST_ROWS: readonly ChecklistRowDef[] = [
  {
    id: 'row-1',
    rowNumber: 1,
    title: 'پذیرش و خلاصه ترخیص',
    sheetColor: {
      colorName: 'قهوه‌ای / عنابی',
      hex: '#78350F',
      headerBgClass: 'bg-amber-950/[0.06] dark:bg-amber-900/20',
      swatchClass: 'bg-amber-900 dark:bg-amber-700',
      accentTextClass: 'text-amber-950 dark:text-amber-200',
      topStripClass: 'bg-amber-900 dark:bg-amber-700',
    },
    items: [
      { id: 'r1-i1', label: 'ثبت تشخیص‌ها و اقدامات درمانی' },
      { id: 'r1-i2', label: 'مهر و امضا پزشک معالج' },
      { id: 'r1-i3', label: 'مهر و امضا سرپرستار' },
    ],
  },
  {
    id: 'row-2',
    rowNumber: 2,
    title: 'خلاصه پرونده',
    sheetColor: {
      colorName: 'زرد کهربایی',
      hex: '#D97706',
      headerBgClass: 'bg-amber-50/90 dark:bg-amber-950/35',
      swatchClass: 'bg-amber-500',
      accentTextClass: 'text-amber-900 dark:text-amber-200',
      topStripClass: 'bg-amber-500',
    },
    items: [
      { id: 'r2-i1', label: 'وجود اصل برگه خلاصه پرونده' },
      { id: 'r2-i2', label: 'مهر و امضا پزشک معالج' },
      { id: 'r2-i3', label: 'تاریخ ترخیص در سربرگ' },
    ],
  },
  {
    id: 'row-3',
    rowNumber: 3,
    title: 'شرح حال',
    sheetColor: {
      colorName: 'زرد',
      hex: '#CA8A04',
      headerBgClass: 'bg-yellow-50/90 dark:bg-yellow-950/30',
      swatchClass: 'bg-yellow-500',
      accentTextClass: 'text-yellow-900 dark:text-yellow-200',
      topStripClass: 'bg-yellow-500',
    },
    items: [
      { id: 'r3-i1', label: 'تکمیل برگه شرح حال' },
      { id: 'r3-i2', label: 'مهر و امضا پزشک معالج' },
    ],
  },
  {
    id: 'row-4',
    rowNumber: 4,
    title: 'سیر بیماری',
    sheetColor: {
      colorName: 'آبی آسمانی',
      hex: '#0284C7',
      headerBgClass: 'bg-sky-50/90 dark:bg-sky-950/35',
      swatchClass: 'bg-sky-500',
      accentTextClass: 'text-sky-900 dark:text-sky-200',
      topStripClass: 'bg-sky-500',
    },
    items: [
      { id: 'r4-i1', label: 'ثبت روزانه سیر بیماری' },
      { id: 'r4-i2', label: 'مهر و امضا پزشک معالج' },
    ],
  },
  {
    id: 'row-5',
    rowNumber: 5,
    title: 'برگه مشاوره',
    sheetColor: {
      colorName: 'خاکستری (طوسی)',
      hex: '#64748B',
      headerBgClass: 'bg-slate-100/90 dark:bg-slate-800/75',
      swatchClass: 'bg-slate-500 dark:bg-slate-400',
      accentTextClass: 'text-slate-800 dark:text-slate-200',
      topStripClass: 'bg-slate-500 dark:bg-slate-400',
    },
    items: [
      { id: 'r5-i1', label: 'تکمیل سربرگ مشاوره و ساعت' },
      { id: 'r5-i2', label: 'تکمیل درخواست مشاوره توسط پزشک معالج' },
      { id: 'r5-i3', label: 'تکمیل قسمت پزشک مشاوره دهنده و تعداد برگه‌های مشاوره و گواهی' },
    ],
  },
  {
    id: 'row-6',
    rowNumber: 6,
    title: 'مراقبت قبل از عمل',
    sheetColor: {
      colorName: 'سبز',
      hex: '#15803D',
      headerBgClass: 'bg-green-50/90 dark:bg-green-950/35',
      swatchClass: 'bg-green-600 dark:bg-green-500',
      accentTextClass: 'text-green-900 dark:text-green-200',
      topStripClass: 'bg-green-600 dark:bg-green-500',
    },
    items: [
      { id: 'r6-i1', label: 'تکمیل کلیه آیتم‌های مربوط به برگه مراقبت قبل از عمل' },
      { id: 'r6-i2', label: 'مهر و امضا پرستار بخش و اتاق عمل' },
    ],
  },
  {
    id: 'row-7',
    rowNumber: 7,
    title: 'زایمان طبیعی',
    sheetColor: {
      colorName: 'سرخابی ملایم',
      hex: '#BE185D',
      headerBgClass: 'bg-rose-50/80 dark:bg-rose-950/35',
      swatchClass: 'bg-rose-500',
      accentTextClass: 'text-rose-900 dark:text-rose-200',
      topStripClass: 'bg-rose-500',
    },
    items: [
      { id: 'r7-i1', label: 'تکمیل قسمت مربوط به شرح عمل زایمان طبیعی' },
      { id: 'r7-i2', label: 'ثبت آیتم‌های مربوط به مراقبت‌های زایمان' },
    ],
  },
  {
    id: 'row-8',
    rowNumber: 8,
    title: 'بیهوشی',
    sheetColor: {
      colorName: 'سبز چمنی',
      hex: '#65A30D',
      headerBgClass: 'bg-lime-50/90 dark:bg-lime-950/30',
      swatchClass: 'bg-lime-600 dark:bg-lime-500',
      accentTextClass: 'text-lime-950 dark:text-lime-200',
      topStripClass: 'bg-lime-600 dark:bg-lime-500',
    },
    items: [
      { id: 'r8-i1', label: 'وجود اطلاعات مربوط به چارت بیهوشی و مدت زمان بیهوشی' },
      { id: 'r8-i2', label: 'مهر امضا پزشک بیهوشی و گواهی' },
    ],
  },
  {
    id: 'row-9',
    rowNumber: 9,
    title: 'برگه عمل',
    sheetColor: {
      colorName: 'قرمز',
      hex: '#DC2626',
      headerBgClass: 'bg-red-50/85 dark:bg-red-950/35',
      swatchClass: 'bg-red-600 dark:bg-red-500',
      accentTextClass: 'text-red-950 dark:text-red-200',
      topStripClass: 'bg-red-600 dark:bg-red-500',
    },
    items: [
      { id: 'r9-i1', label: 'تکمیل سربرگ و ساعت شروع و پایان عمل' },
      { id: 'r9-i2', label: 'ثبت تشخیص‌های عمل و مهر و امضا جراح و کمک جراح' },
      { id: 'r9-i3', label: 'امضا پرستار عمل و تکمیل کادر مربوطه و گواهی' },
    ],
  },
  {
    id: 'row-10',
    rowNumber: 10,
    title: 'برگه مراقبت بعد از عمل جراحی',
    sheetColor: {
      colorName: 'سبز مغزپسته‌ای',
      hex: '#10B981',
      headerBgClass: 'bg-emerald-50/85 dark:bg-emerald-950/35',
      swatchClass: 'bg-emerald-500',
      accentTextClass: 'text-emerald-950 dark:text-emerald-200',
      topStripClass: 'bg-emerald-500',
    },
    items: [
      { id: 'r10-i1', label: 'وجود نمودار بعد از عمل' },
      { id: 'r10-i2', label: 'مهر و امضا پزشک بیهوشی و مشاهدات پرستار در پشت برگه' },
    ],
  },
  {
    id: 'row-11',
    rowNumber: 11,
    title: 'برگه دستورات پزشک',
    sheetColor: {
      colorName: 'طوسی روشن',
      hex: '#94A3B8',
      headerBgClass: 'bg-zinc-100/90 dark:bg-zinc-800/75',
      swatchClass: 'bg-zinc-400',
      accentTextClass: 'text-zinc-900 dark:text-zinc-200',
      topStripClass: 'bg-zinc-400',
    },
    items: [
      { id: 'r11-i1', label: 'ثبت ساعت و تاریخ دستورات پزشک به همراه مهر و امضا پزشک' },
      { id: 'r11-i2', label: 'مهر و امضا پرستار و چک پرستار با خودکار' },
      { id: 'r11-i3', label: 'در صورت وجود دستورات شفاهی، مهر و امضا ۲ پرستار شاهد' },
    ],
  },
  {
    id: 'row-12',
    rowNumber: 12,
    title: 'گزارش پرستاری',
    sheetColor: {
      colorName: 'نارنجی',
      hex: '#EA580C',
      headerBgClass: 'bg-orange-50/90 dark:bg-orange-950/35',
      swatchClass: 'bg-orange-500',
      accentTextClass: 'text-orange-950 dark:text-orange-200',
      topStripClass: 'bg-orange-500',
    },
    items: [
      { id: 'r12-i1', label: 'ثبت تاریخ و ساعت و مهر و امضا پرستار' },
      { id: 'r12-i2', label: 'در صورت بستری در بخش‌های ویژه، وجود گزارشات پرستاری بخش‌های ویژه' },
    ],
  },
  {
    id: 'row-13',
    rowNumber: 13,
    title: 'علائم حیاتی',
    sheetColor: {
      colorName: 'بنفش مخملی',
      hex: '#7C3AED',
      headerBgClass: 'bg-violet-50/85 dark:bg-violet-950/35',
      swatchClass: 'bg-violet-600 dark:bg-violet-500',
      accentTextClass: 'text-violet-950 dark:text-violet-200',
      topStripClass: 'bg-violet-600 dark:bg-violet-500',
    },
    items: [
      { id: 'r13-i1', label: 'نمودار و کنترل علائم حیاتی' },
    ],
  },
  {
    id: 'row-14',
    rowNumber: 14,
    title: 'رضایت آگاهانه',
    sheetColor: {
      colorName: 'آبی لاجوردی',
      hex: '#1D4ED8',
      headerBgClass: 'bg-blue-50/85 dark:bg-blue-950/35',
      swatchClass: 'bg-blue-600 dark:bg-blue-500',
      accentTextClass: 'text-blue-950 dark:text-blue-200',
      topStripClass: 'bg-blue-600 dark:bg-blue-500',
    },
    items: [
      { id: 'r14-i1', label: 'مهر و امضا پزشک مربوطه' },
      { id: 'r14-i2', label: 'امضا و اثر انگشت بیمار و همراه بیمار' },
    ],
  },
  {
    id: 'row-15',
    rowNumber: 15,
    title: 'آزمایشات',
    sheetColor: {
      colorName: 'صورتی',
      hex: '#EC4899',
      headerBgClass: 'bg-pink-50/85 dark:bg-pink-950/35',
      swatchClass: 'bg-pink-500',
      accentTextClass: 'text-pink-950 dark:text-pink-200',
      topStripClass: 'bg-pink-500',
    },
    items: [
      { id: 'r15-i1', label: 'ممهور شدن آزمایشات به مهر و امضا پزشک درخواست کننده' },
    ],
  },
];

export const TOTAL_CHECKLIST_ITEMS = CHECKLIST_ROWS.reduce(
  (sum, row) => sum + row.items.length,
  0
);

export const INITIAL_PHYSICIANS: Physician[] = [
  { id: 'doc-1', name: 'دکتر علیرضا رضایی', specialty: 'داخلی', medicalCode: '48210', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-2', name: 'دکتر مریم کریمی', specialty: 'زنان و زایمان', medicalCode: '51904', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-3', name: 'دکتر محمدحسین کاظمی', specialty: 'جراحی عمومی', medicalCode: '39412', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-4', name: 'دکتر سارا احمدی', specialty: 'قلب و عروق', medicalCode: '62018', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-5', name: 'دکتر بهرام شریفی', specialty: 'بیهوشی و مراقبت‌های ویژه', medicalCode: '44780', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-6', name: 'دکتر نسرین حسینی', specialty: 'اطفال و نوزادان', medicalCode: '55193', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-7', name: 'دکتر امیرعباس موسوی', specialty: 'طب اورژانس', medicalCode: '71342', updatedAt: '2026-01-01T08:00:00.000Z' },
  { id: 'doc-8', name: 'دکتر فرزانه یوسفی', specialty: 'مغز و اعصاب', medicalCode: '60491', updatedAt: '2026-01-01T08:00:00.000Z' },
];
