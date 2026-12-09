import { getBrandLogoSvgString } from '../components/BrandLogo';
import type { AnalyticsReport } from './analytics';
import { getTodayJalali, toPersianDigits } from './jalali';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatPct(value: number): string {
  return `${toPersianDigits(value.toFixed(1))}٪`;
}

export function exportAnalyticsReportHtml(
  report: AnalyticsReport,
  scopeSummary: string
): void {
  const logoSvg = getBrandLogoSvgString('#0F766E', 56);
  const todayJalali = toPersianDigits(getTodayJalali());

  const rowDefectRows = report.rowErrorBreakdown
    .map(
      (r) => `
      <tr>
        <td>
          <span class="swatch" style="background:${escapeHtml(r.sheetColorHex)}"></span>
          ${escapeHtml(r.title)}
        </td>
        <td class="num">${toPersianDigits(r.itemDefectCount)}</td>
        <td class="num">${formatPct(r.itemDefectPercent)}</td>
        <td class="num">${toPersianDigits(r.defectiveCount)}</td>
        <td class="num">${formatPct(r.rowDefectPercent)}</td>
      </tr>`
    )
    .join('');

  const wardRows = report.wardBreakdown
    .map(
      (w) => `
      <tr>
        <td>${escapeHtml(w.ward)}</td>
        <td class="num">${toPersianDigits(w.totalAdmissions)}</td>
        <td class="num">${toPersianDigits(w.totalDefectItems)} (${formatPct(w.itemDefectPercent)})</td>
        <td class="num">${toPersianDigits(w.totalDefectiveRows)} (${formatPct(w.rowDefectPercent)})</td>
        <td class="num">${toPersianDigits(w.zeroDefectCount)} (${formatPct(w.zeroDefectPercent)})</td>
      </tr>`
    )
    .join('');

  const physicianRows = report.physicianBreakdown
    .map(
      (p) => `
      <tr>
        <td>${escapeHtml(p.physicianName)}</td>
        <td class="num">${toPersianDigits(p.totalAdmissions)}</td>
        <td class="num">${toPersianDigits(p.totalDefectItems)} (${formatPct(p.itemDefectPercent)})</td>
        <td class="num">${toPersianDigits(p.totalDefectiveRows)} (${formatPct(p.rowDefectPercent)})</td>
        <td class="num">${toPersianDigits(p.meanDefectsPerRecord.toFixed(1))}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>گزارش تحلیلی ارزیابی کمی پرونده‌های پزشکی</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: Vazirmatn, Tahoma, "Segoe UI", sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.6;
    }
    .container { max-width: 1020px; margin: 0 auto; }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      border-bottom: 2px solid #0f766e;
      padding-bottom: 16px;
      margin-bottom: 22px;
    }
    .brand { display: flex; align-items: center; gap: 14px; }
    .brand h1 { margin: 0; font-size: 20px; color: #0f172a; }
    .brand p { margin: 4px 0 0; font-size: 13px; color: #475569; }
    .meta { text-align: left; font-size: 12px; color: #475569; white-space: nowrap; }
    .kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 24px;
    }
    .kpi {
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      padding: 12px 14px;
      background: #f8fafc;
    }
    .kpi-label { font-size: 12px; color: #475569; }
    .kpi-value { font-size: 20px; font-weight: 700; margin-top: 4px; color: #0f172a; }
    .kpi-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    h2 { font-size: 15px; margin: 24px 0 10px; color: #0f172a; border-right: 4px solid #0f766e; padding-right: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 18px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; text-align: right; }
    th { background: #f1f5f9; color: #334155; font-weight: 700; }
    .num { text-align: left; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .swatch { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-left: 6px; vertical-align: middle; }
    @media print {
      body { padding: 12px; }
      .kpis { break-inside: avoid; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="brand">
        ${logoSvg}
        <div>
          <h1>گزارش تحلیلی و آماری ارزیابی کمی پرونده‌های پزشکی</h1>
          <p>${escapeHtml(scopeSummary)}</p>
        </div>
      </div>
      <div class="meta">
        <div>تاریخ تهیه گزارش: ${todayJalali}</div>
        <div>سامانه ممیزی پرونده پزشکی</div>
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <div class="kpi-label">تعداد کل پرونده‌ها</div>
        <div class="kpi-value">${toPersianDigits(report.totalRecords)} پرونده</div>
        <div class="kpi-sub">میانگین نقص: ${toPersianDigits(report.meanDefectsPerRecord.toFixed(1))} · میانه: ${toPersianDigits(report.medianDefectsPerRecord.toFixed(1))}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">پرونده‌های بدون نقص</div>
        <div class="kpi-value">${toPersianDigits(report.zeroDefectRecordsCount)} (${formatPct(report.zeroDefectRecordsPercent)})</div>
        <div class="kpi-sub">بیشینه نقص در یک پرونده: ${toPersianDigits(report.maxDefectsPerRecord)}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">مجموع نواقص آیتمی</div>
        <div class="kpi-value">${toPersianDigits(report.totalDefectItems)} (${formatPct(report.overallItemDefectPercent)})</div>
        <div class="kpi-sub">از ${toPersianDigits(report.totalItemsEvaluated)} آیتم ارزیابی‌شده</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">نواقص در سطح برگه‌ها</div>
        <div class="kpi-value">${toPersianDigits(report.totalDefectiveRows)} (${formatPct(report.overallRowDefectPercent)})</div>
        <div class="kpi-sub">از ${toPersianDigits(report.totalRowsEvaluated)} برگه ارزیابی‌شده</div>
      </div>
    </div>

    <h2>تحلیل نواقص به تفکیک برگه‌های پرونده (تعداد و درصد)</h2>
    <table>
      <thead>
        <tr>
          <th>عنوان برگه پرونده</th>
          <th class="num">تعداد نقص آیتمی</th>
          <th class="num">درصد نقص آیتمی</th>
          <th class="num">پرونده‌های دارای نقص</th>
          <th class="num">درصد پرونده‌های ناقص</th>
        </tr>
      </thead>
      <tbody>${rowDefectRows}</tbody>
    </table>

    <h2>گزارش تفکیکی بخش‌های بستری</h2>
    <table>
      <thead>
        <tr>
          <th>بخش بستری</th>
          <th class="num">تعداد پرونده</th>
          <th class="num">نقص آیتمی</th>
          <th class="num">بخش ناقص</th>
          <th class="num">پرونده بدون نقص</th>
        </tr>
      </thead>
      <tbody>${wardRows}</tbody>
    </table>

    <h2>گزارش تفکیکی پزشکان معالج</h2>
    <table>
      <thead>
        <tr>
          <th>نام پزشک</th>
          <th class="num">تعداد بستری</th>
          <th class="num">نقص آیتمی</th>
          <th class="num">بخش ناقص</th>
          <th class="num">میانگین نقص/پرونده</th>
        </tr>
      </thead>
      <tbody>${physicianRows}</tbody>
    </table>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hospital-audit-report-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
