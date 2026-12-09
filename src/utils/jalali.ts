import type { DateRangePreset } from '../types/audit';

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const JALALI_WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

export function normalizeDigits(input: string): string {
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return input
    .replace(/[۰-۹]/g, (ch) => String(persianDigits.indexOf(ch)))
    .replace(/[٠-٩]/g, (ch) => String(arabicDigits.indexOf(ch)));
}

export function toPersianDigits(input: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, (d) => persianDigits[Number(d)]);
}

function div(a: number, b: number): number {
  return Math.trunc(a / b);
}

function mod(a: number, b: number): number {
  return a - div(a, b) * b;
}

const JALALI_BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

function jalCal(jy: number) {
  const bl = JALALI_BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = JALALI_BREAKS[0];
  let jm = 0;
  let jump = 0;
  let n = 0;

  if (jy < jp || jy >= JALALI_BREAKS[bl - 1]) {
    throw new Error(`Invalid Jalali year: ${jy}`);
  }

  for (let i = 1; i < bl; i += 1) {
    jm = JALALI_BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) {
    leap = 4;
  }

  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm = 0;
  let jd = 0;

  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }

  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function gregorianToJalali(gy: number, gm: number, gd: number) {
  return d2j(g2d(gy, gm, gd));
}

export function jalaliToGregorian(jy: number, jm: number, jd: number) {
  return d2g(j2d(jy, jm, jd));
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatJalaliParts(jy: number, jm: number, jd: number): string {
  return `${jy}/${pad2(jm)}/${pad2(jd)}`;
}

export function formatISOParts(gy: number, gm: number, gd: number): string {
  return `${gy}-${pad2(gm)}-${pad2(gd)}`;
}

export function parseJalaliString(input: string): { jy: number; jm: number; jd: number } | null {
  const clean = normalizeDigits(input).trim().replace(/-/g, '/');
  const match = clean.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!match) return null;
  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);
  if (jy < 1300 || jy > 1500 || jm < 1 || jm > 12) return null;
  const maxDay = getJalaliMonthLength(jy, jm);
  if (jd < 1 || jd > maxDay) return null;
  return { jy, jm, jd };
}

export function jalaliStringToISO(jalaliStr: string): string | null {
  const parsed = parseJalaliString(jalaliStr);
  if (!parsed) return null;
  const { gy, gm, gd } = jalaliToGregorian(parsed.jy, parsed.jm, parsed.jd);
  return formatISOParts(gy, gm, gd);
}

export function isoToJalaliString(isoStr: string): string {
  const match = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';
  const { jy, jm, jd } = gregorianToJalali(
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  );
  return formatJalaliParts(jy, jm, jd);
}

export function getTodayISO(): string {
  const now = new Date();
  return formatISOParts(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function getTodayJalali(): string {
  return isoToJalaliString(getTodayISO());
}

export function getJalaliMonthLabel(jalaliYearMonth: string): string {
  const parts = normalizeDigits(jalaliYearMonth).split('/');
  if (parts.length < 2) return jalaliYearMonth;
  const jy = Number(parts[0]);
  const jm = Number(parts[1]);
  const monthName = JALALI_MONTH_NAMES[jm - 1] ?? '';
  return `${monthName} ${toPersianDigits(jy)}`;
}

export function getJalaliFirstWeekdaySaturday0(jy: number, jm: number): number {
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, 1);
  const jsDay = new Date(gy, gm - 1, gd).getDay(); // 0=Sun..6=Sat
  return (jsDay + 1) % 7; // 0=Sat..6=Fri
}

export function subtractJalaliMonths(
  jy: number,
  jm: number,
  jd: number,
  monthsToSubtract: number
): { jy: number; jm: number; jd: number } {
  const totalMonths = jy * 12 + (jm - 1) - monthsToSubtract;
  const newJy = Math.floor(totalMonths / 12);
  const newJm = (totalMonths % 12) + 1;
  const maxDay = getJalaliMonthLength(newJy, newJm);
  return { jy: newJy, jm: newJm, jd: Math.min(jd, maxDay) };
}

export function getDateRangeBounds(
  preset: DateRangePreset,
  referenceISO: string,
  customStartJalali?: string,
  customEndJalali?: string
): { startISO?: string; endISO?: string } {
  if (preset === 'all') return {};

  if (preset === 'custom') {
    const startISO = customStartJalali ? jalaliStringToISO(customStartJalali) ?? undefined : undefined;
    const endISO = customEndJalali ? jalaliStringToISO(customEndJalali) ?? undefined : undefined;
    return { startISO, endISO };
  }

  const refJalali = parseJalaliString(isoToJalaliString(referenceISO));
  if (!refJalali) return {};

  const monthsMap: Record<Exclude<DateRangePreset, 'all' | 'custom'>, number> = {
    '1m': 1,
    '3m': 3,
    '6m': 6,
    '12m': 12,
  };

  const startJalali = subtractJalaliMonths(
    refJalali.jy,
    refJalali.jm,
    refJalali.jd,
    monthsMap[preset]
  );
  const startG = jalaliToGregorian(startJalali.jy, startJalali.jm, startJalali.jd);
  return {
    startISO: formatISOParts(startG.gy, startG.gm, startG.gd),
    endISO: referenceISO,
  };
}
