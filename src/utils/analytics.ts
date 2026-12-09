import { CHECKLIST_ROWS } from '../data/checklistSchema';
import type { AnalyticsGroupMode, AuditRecord } from '../types/audit';
import { getJalaliMonthLabel, isoToJalaliString, normalizeDigits } from './jalali';

export interface RecordSummary {
  totalItemsEvaluated: number;
  completeItemsCount: number;
  defectItemsCount: number;
  totalRowsEvaluated: number;
  defectiveRowsCount: number;
  itemDefectPercent: number;
  rowDefectPercent: number;
}

export function computeRecordSummary(record: AuditRecord): RecordSummary {
  let totalItemsEvaluated = 0;
  let completeItemsCount = 0;
  let defectItemsCount = 0;
  let totalRowsEvaluated = 0;
  let defectiveRowsCount = 0;

  for (const row of CHECKLIST_ROWS) {
    let rowHasEvaluated = false;
    let rowHasDefect = false;

    for (const item of row.items) {
      const val = record.evaluations[item.id];
      if (val === 'complete') {
        totalItemsEvaluated += 1;
        completeItemsCount += 1;
        rowHasEvaluated = true;
      } else if (val === 'defect') {
        totalItemsEvaluated += 1;
        defectItemsCount += 1;
        rowHasEvaluated = true;
        rowHasDefect = true;
      }
    }

    if (rowHasEvaluated) totalRowsEvaluated += 1;
    if (rowHasDefect) defectiveRowsCount += 1;
  }

  return {
    totalItemsEvaluated,
    completeItemsCount,
    defectItemsCount,
    totalRowsEvaluated,
    defectiveRowsCount,
    itemDefectPercent:
      totalItemsEvaluated > 0 ? (defectItemsCount / totalItemsEvaluated) * 100 : 0,
    rowDefectPercent:
      totalRowsEvaluated > 0 ? (defectiveRowsCount / totalRowsEvaluated) * 100 : 0,
  };
}

export interface AnalyticsFilterOptions {
  mode: AnalyticsGroupMode;
  selectedWard: string; // 'ALL' or ward name
  selectedPhysician: string; // 'ALL' or physicianName
  startISO?: string;
  endISO?: string;
}

export interface MonthlyMetric {
  jalaliYearMonth: string; // e.g. '1405/09'
  label: string;
  recordCount: number;
  defectItemsCount: number;
  itemDefectPercent: number;
  defectiveRowsCount: number;
  rowDefectPercent: number;
  zeroDefectCount: number;
}

export interface PhysicianMetric {
  physicianName: string;
  totalAdmissions: number;
  totalDefectItems: number;
  totalItemsEvaluated: number;
  itemDefectPercent: number;
  totalDefectiveRows: number;
  totalRowsEvaluated: number;
  rowDefectPercent: number;
  zeroDefectCount: number;
  zeroDefectPercent: number;
  meanDefectsPerRecord: number;
}

export interface WardMetric {
  ward: string;
  totalAdmissions: number;
  totalDefectItems: number;
  totalItemsEvaluated: number;
  itemDefectPercent: number;
  totalDefectiveRows: number;
  totalRowsEvaluated: number;
  rowDefectPercent: number;
  zeroDefectCount: number;
  zeroDefectPercent: number;
  meanDefectsPerRecord: number;
}

export interface RowErrorMetric {
  rowId: string;
  rowNumber: number;
  title: string;
  sheetColorHex: string;
  sheetColorName: string;
  evaluatedCount: number;
  defectiveCount: number;
  rowDefectPercent: number;
  itemEvaluatedCount: number;
  itemDefectCount: number;
  itemDefectPercent: number;
  shareOfAllDefectsPercent: number;
  paretoCumulativePercent: number;
  isParetoVitalFew: boolean;
  topDefectiveItemLabel: string | null;
}

export interface SeverityBucketMetric {
  key: 'zero' | 'low' | 'medium' | 'high';
  label: string;
  count: number;
  percent: number;
}

export interface TopDefectiveItemMetric {
  itemId: string;
  itemLabel: string;
  rowTitle: string;
  sheetColorHex: string;
  evaluatedCount: number;
  defectCount: number;
  defectPercent: number;
}

export interface AnalyticsReport {
  totalRecords: number;
  zeroDefectRecordsCount: number;
  zeroDefectRecordsPercent: number;
  meanDefectsPerRecord: number;
  medianDefectsPerRecord: number;
  maxDefectsPerRecord: number;
  totalItemsEvaluated: number;
  totalDefectItems: number;
  overallItemDefectPercent: number;
  totalRowsEvaluated: number;
  totalDefectiveRows: number;
  overallRowDefectPercent: number;
  monthlyCounts: MonthlyMetric[];
  physicianBreakdown: PhysicianMetric[];
  wardBreakdown: WardMetric[];
  rowErrorBreakdown: RowErrorMetric[];
  topErrorRow: RowErrorMetric | null;
  severityDistribution: SeverityBucketMetric[];
  topDefectiveItems: TopDefectiveItemMetric[];
}

export function normalizeSearchText(text: string): string {
  return normalizeDigits(text)
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/‌/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function computeAnalyticsReport(
  allRecords: AuditRecord[],
  filters: AnalyticsFilterOptions
): AnalyticsReport {
  const activeRecords = allRecords.filter((r) => !r.deletedAt);

  const dateFiltered = activeRecords.filter((r) => {
    if (filters.startISO && r.dischargeDateISO < filters.startISO) {
      return false;
    }
    if (filters.endISO && r.dischargeDateISO > filters.endISO) {
      return false;
    }
    return true;
  });

  const scopedRecords = dateFiltered.filter((r) => {
    if (filters.mode === 'ward' && filters.selectedWard !== 'ALL') {
      return r.ward === filters.selectedWard;
    }
    if (filters.mode === 'physician' && filters.selectedPhysician !== 'ALL') {
      return r.physicianName === filters.selectedPhysician;
    }
    return true;
  });

  let totalItemsEvaluated = 0;
  let totalDefectItems = 0;
  let totalRowsEvaluated = 0;
  let totalDefectiveRows = 0;
  let zeroDefectRecordsCount = 0;
  const defectCountsPerRecord: number[] = [];

  let sevZero = 0;
  let sevLow = 0;
  let sevMed = 0;
  let sevHigh = 0;

  const monthlyMap = new Map<
    string,
    {
      count: number;
      defectItems: number;
      evalItems: number;
      defectiveRows: number;
      evalRows: number;
      zeroDefectCount: number;
    }
  >();

  const rowAccumulators = new Map<
    string,
    {
      evaluatedCount: number;
      defectiveCount: number;
      itemEvaluatedCount: number;
      itemDefectCount: number;
      itemDefectCountsById: Map<string, number>;
    }
  >();

  const itemAccumulators = new Map<
    string,
    {
      itemLabel: string;
      rowTitle: string;
      sheetColorHex: string;
      evaluatedCount: number;
      defectCount: number;
    }
  >();

  for (const row of CHECKLIST_ROWS) {
    rowAccumulators.set(row.id, {
      evaluatedCount: 0,
      defectiveCount: 0,
      itemEvaluatedCount: 0,
      itemDefectCount: 0,
      itemDefectCountsById: new Map(),
    });
    for (const item of row.items) {
      itemAccumulators.set(item.id, {
        itemLabel: item.label,
        rowTitle: row.title,
        sheetColorHex: row.sheetColor.hex,
        evaluatedCount: 0,
        defectCount: 0,
      });
    }
  }

  for (const rec of scopedRecords) {
    const summary = computeRecordSummary(rec);
    totalItemsEvaluated += summary.totalItemsEvaluated;
    totalDefectItems += summary.defectItemsCount;
    totalRowsEvaluated += summary.totalRowsEvaluated;
    totalDefectiveRows += summary.defectiveRowsCount;
    defectCountsPerRecord.push(summary.defectItemsCount);

    if (summary.defectItemsCount === 0 && summary.totalItemsEvaluated > 0) {
      zeroDefectRecordsCount += 1;
    }

    if (summary.defectItemsCount === 0) sevZero += 1;
    else if (summary.defectItemsCount <= 2) sevLow += 1;
    else if (summary.defectItemsCount <= 5) sevMed += 1;
    else sevHigh += 1;

    const jalaliStr = rec.dischargeDateJalali || isoToJalaliString(rec.dischargeDateISO);
    const ym = normalizeDigits(jalaliStr).slice(0, 7);
    if (ym.length === 7) {
      const m = monthlyMap.get(ym) ?? {
        count: 0,
        defectItems: 0,
        evalItems: 0,
        defectiveRows: 0,
        evalRows: 0,
        zeroDefectCount: 0,
      };
      m.count += 1;
      m.defectItems += summary.defectItemsCount;
      m.evalItems += summary.totalItemsEvaluated;
      m.defectiveRows += summary.defectiveRowsCount;
      m.evalRows += summary.totalRowsEvaluated;
      if (summary.defectItemsCount === 0 && summary.totalItemsEvaluated > 0) {
        m.zeroDefectCount += 1;
      }
      monthlyMap.set(ym, m);
    }

    for (const row of CHECKLIST_ROWS) {
      const acc = rowAccumulators.get(row.id)!;
      let rowEval = false;
      let rowDefect = false;

      for (const item of row.items) {
        const val = rec.evaluations[item.id];
        const itemAcc = itemAccumulators.get(item.id)!;
        if (val === 'complete' || val === 'defect') {
          rowEval = true;
          acc.itemEvaluatedCount += 1;
          itemAcc.evaluatedCount += 1;
          if (val === 'defect') {
            rowDefect = true;
            acc.itemDefectCount += 1;
            itemAcc.defectCount += 1;
            acc.itemDefectCountsById.set(
              item.id,
              (acc.itemDefectCountsById.get(item.id) ?? 0) + 1
            );
          }
        }
      }

      if (rowEval) acc.evaluatedCount += 1;
      if (rowDefect) acc.defectiveCount += 1;
    }
  }

  // Descriptive stats for defects per record
  const sortedDefects = [...defectCountsPerRecord].sort((a, b) => a - b);
  const meanDefectsPerRecord =
    scopedRecords.length > 0 ? totalDefectItems / scopedRecords.length : 0;
  const maxDefectsPerRecord =
    sortedDefects.length > 0 ? sortedDefects[sortedDefects.length - 1] : 0;
  let medianDefectsPerRecord = 0;
  if (sortedDefects.length > 0) {
    const mid = Math.floor(sortedDefects.length / 2);
    medianDefectsPerRecord =
      sortedDefects.length % 2 === 0
        ? (sortedDefects[mid - 1] + sortedDefects[mid]) / 2
        : sortedDefects[mid];
  }

  // Physician breakdown reflects scoped ward (if ward selected) or all physicians in range
  const physicianSource =
    filters.mode === 'ward' ? scopedRecords : dateFiltered;
  const physicianMap = new Map<
    string,
    {
      admissions: number;
      defectItems: number;
      evalItems: number;
      defectiveRows: number;
      evalRows: number;
      zeroDefectCount: number;
    }
  >();

  for (const rec of physicianSource) {
    const key = rec.physicianName.trim() || 'نامشخص';
    const summary = computeRecordSummary(rec);
    const cur = physicianMap.get(key) ?? {
      admissions: 0,
      defectItems: 0,
      evalItems: 0,
      defectiveRows: 0,
      evalRows: 0,
      zeroDefectCount: 0,
    };
    cur.admissions += 1;
    cur.defectItems += summary.defectItemsCount;
    cur.evalItems += summary.totalItemsEvaluated;
    cur.defectiveRows += summary.defectiveRowsCount;
    cur.evalRows += summary.totalRowsEvaluated;
    if (summary.defectItemsCount === 0 && summary.totalItemsEvaluated > 0) {
      cur.zeroDefectCount += 1;
    }
    physicianMap.set(key, cur);
  }

  // Ward breakdown reflects scoped physician (if physician selected) or all wards in range
  const wardSource =
    filters.mode === 'physician' ? scopedRecords : dateFiltered;
  const wardMap = new Map<
    string,
    {
      admissions: number;
      defectItems: number;
      evalItems: number;
      defectiveRows: number;
      evalRows: number;
      zeroDefectCount: number;
    }
  >();

  for (const rec of wardSource) {
    const key = rec.ward.trim() || 'نامشخص';
    const summary = computeRecordSummary(rec);
    const cur = wardMap.get(key) ?? {
      admissions: 0,
      defectItems: 0,
      evalItems: 0,
      defectiveRows: 0,
      evalRows: 0,
      zeroDefectCount: 0,
    };
    cur.admissions += 1;
    cur.defectItems += summary.defectItemsCount;
    cur.evalItems += summary.totalItemsEvaluated;
    cur.defectiveRows += summary.defectiveRowsCount;
    cur.evalRows += summary.totalRowsEvaluated;
    if (summary.defectItemsCount === 0 && summary.totalItemsEvaluated > 0) {
      cur.zeroDefectCount += 1;
    }
    wardMap.set(key, cur);
  }

  const monthlyCounts: MonthlyMetric[] = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([ym, data]) => ({
      jalaliYearMonth: ym,
      label: getJalaliMonthLabel(ym),
      recordCount: data.count,
      defectItemsCount: data.defectItems,
      itemDefectPercent:
        data.evalItems > 0 ? (data.defectItems / data.evalItems) * 100 : 0,
      defectiveRowsCount: data.defectiveRows,
      rowDefectPercent:
        data.evalRows > 0 ? (data.defectiveRows / data.evalRows) * 100 : 0,
      zeroDefectCount: data.zeroDefectCount,
    }));

  const physicianBreakdown: PhysicianMetric[] = Array.from(physicianMap.entries())
    .map(([physicianName, d]) => ({
      physicianName,
      totalAdmissions: d.admissions,
      totalDefectItems: d.defectItems,
      totalItemsEvaluated: d.evalItems,
      itemDefectPercent: d.evalItems > 0 ? (d.defectItems / d.evalItems) * 100 : 0,
      totalDefectiveRows: d.defectiveRows,
      totalRowsEvaluated: d.evalRows,
      rowDefectPercent: d.evalRows > 0 ? (d.defectiveRows / d.evalRows) * 100 : 0,
      zeroDefectCount: d.zeroDefectCount,
      zeroDefectPercent:
        d.admissions > 0 ? (d.zeroDefectCount / d.admissions) * 100 : 0,
      meanDefectsPerRecord: d.admissions > 0 ? d.defectItems / d.admissions : 0,
    }))
    .sort(
      (a, b) =>
        b.totalAdmissions - a.totalAdmissions ||
        b.itemDefectPercent - a.itemDefectPercent
    );

  const wardBreakdown: WardMetric[] = Array.from(wardMap.entries())
    .map(([ward, d]) => ({
      ward,
      totalAdmissions: d.admissions,
      totalDefectItems: d.defectItems,
      totalItemsEvaluated: d.evalItems,
      itemDefectPercent: d.evalItems > 0 ? (d.defectItems / d.evalItems) * 100 : 0,
      totalDefectiveRows: d.defectiveRows,
      totalRowsEvaluated: d.evalRows,
      rowDefectPercent: d.evalRows > 0 ? (d.defectiveRows / d.evalRows) * 100 : 0,
      zeroDefectCount: d.zeroDefectCount,
      zeroDefectPercent:
        d.admissions > 0 ? (d.zeroDefectCount / d.admissions) * 100 : 0,
      meanDefectsPerRecord: d.admissions > 0 ? d.defectItems / d.admissions : 0,
    }))
    .sort(
      (a, b) =>
        b.totalAdmissions - a.totalAdmissions ||
        b.itemDefectPercent - a.itemDefectPercent
    );

  const rawRowList = CHECKLIST_ROWS.map((row) => {
    const acc = rowAccumulators.get(row.id)!;
    let topItemId: string | null = null;
    let topItemCount = 0;
    for (const [itemId, cnt] of acc.itemDefectCountsById.entries()) {
      if (cnt > topItemCount) {
        topItemCount = cnt;
        topItemId = itemId;
      }
    }
    const topItemDef = topItemId
      ? row.items.find((i) => i.id === topItemId)?.label ?? null
      : null;

    return {
      rowId: row.id,
      rowNumber: row.rowNumber,
      title: row.title,
      sheetColorHex: row.sheetColor.hex,
      sheetColorName: row.sheetColor.colorName,
      evaluatedCount: acc.evaluatedCount,
      defectiveCount: acc.defectiveCount,
      rowDefectPercent:
        acc.evaluatedCount > 0 ? (acc.defectiveCount / acc.evaluatedCount) * 100 : 0,
      itemEvaluatedCount: acc.itemEvaluatedCount,
      itemDefectCount: acc.itemDefectCount,
      itemDefectPercent:
        acc.itemEvaluatedCount > 0
          ? (acc.itemDefectCount / acc.itemEvaluatedCount) * 100
          : 0,
      topDefectiveItemLabel: topItemDef,
    };
  }).sort(
    (a, b) =>
      b.itemDefectCount - a.itemDefectCount ||
      b.rowDefectPercent - a.rowDefectPercent ||
      a.rowNumber - b.rowNumber
  );

  // Pareto 80/20 cumulative defect share calculation
  let cumulativeShare = 0;
  let crossedEighty = false;
  const rowErrorBreakdown: RowErrorMetric[] = rawRowList.map((row) => {
    const shareOfAllDefectsPercent =
      totalDefectItems > 0 ? (row.itemDefectCount / totalDefectItems) * 100 : 0;
    const prevCumulative = cumulativeShare;
    cumulativeShare = Math.min(100, cumulativeShare + shareOfAllDefectsPercent);
    const isParetoVitalFew =
      row.itemDefectCount > 0 && (!crossedEighty || prevCumulative < 80);
    if (cumulativeShare >= 80) crossedEighty = true;

    return {
      ...row,
      shareOfAllDefectsPercent,
      paretoCumulativePercent: cumulativeShare,
      isParetoVitalFew,
    };
  });

  // Sort for display by rowDefectPercent descending while keeping Pareto metrics attached
  const rowErrorSortedForView = [...rowErrorBreakdown].sort(
    (a, b) =>
      b.rowDefectPercent - a.rowDefectPercent ||
      b.itemDefectCount - a.itemDefectCount ||
      a.rowNumber - b.rowNumber
  );

  const topErrorRow =
    rowErrorSortedForView.find((r) => r.defectiveCount > 0) ?? null;

  const totalCount = scopedRecords.length;
  const severityDistribution: SeverityBucketMetric[] = [
    {
      key: 'zero',
      label: 'بدون نقص (۰ مورد)',
      count: sevZero,
      percent: totalCount > 0 ? (sevZero / totalCount) * 100 : 0,
    },
    {
      key: 'low',
      label: 'نقص جزئی (۱ تا ۲ مورد)',
      count: sevLow,
      percent: totalCount > 0 ? (sevLow / totalCount) * 100 : 0,
    },
    {
      key: 'medium',
      label: 'نقص متوسط (۳ تا ۵ مورد)',
      count: sevMed,
      percent: totalCount > 0 ? (sevMed / totalCount) * 100 : 0,
    },
    {
      key: 'high',
      label: 'نقص بالا (۶ مورد به بالا)',
      count: sevHigh,
      percent: totalCount > 0 ? (sevHigh / totalCount) * 100 : 0,
    },
  ];

  const topDefectiveItems: TopDefectiveItemMetric[] = Array.from(
    itemAccumulators.entries()
  )
    .filter(([, acc]) => acc.defectCount > 0)
    .map(([itemId, acc]) => ({
      itemId,
      itemLabel: acc.itemLabel,
      rowTitle: acc.rowTitle,
      sheetColorHex: acc.sheetColorHex,
      evaluatedCount: acc.evaluatedCount,
      defectCount: acc.defectCount,
      defectPercent:
        acc.evaluatedCount > 0 ? (acc.defectCount / acc.evaluatedCount) * 100 : 0,
    }))
    .sort(
      (a, b) =>
        b.defectCount - a.defectCount || b.defectPercent - a.defectPercent
    )
    .slice(0, 10);

  return {
    totalRecords: scopedRecords.length,
    zeroDefectRecordsCount,
    zeroDefectRecordsPercent:
      scopedRecords.length > 0
        ? (zeroDefectRecordsCount / scopedRecords.length) * 100
        : 0,
    meanDefectsPerRecord,
    medianDefectsPerRecord,
    maxDefectsPerRecord,
    totalItemsEvaluated,
    totalDefectItems,
    overallItemDefectPercent:
      totalItemsEvaluated > 0 ? (totalDefectItems / totalItemsEvaluated) * 100 : 0,
    totalRowsEvaluated,
    totalDefectiveRows,
    overallRowDefectPercent:
      totalRowsEvaluated > 0 ? (totalDefectiveRows / totalRowsEvaluated) * 100 : 0,
    monthlyCounts,
    physicianBreakdown,
    wardBreakdown,
    rowErrorBreakdown: rowErrorSortedForView,
    topErrorRow,
    severityDistribution,
    topDefectiveItems,
  };
}
