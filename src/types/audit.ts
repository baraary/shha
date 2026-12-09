export type ItemEvaluation = 'complete' | 'defect' | null;

export interface ChecklistItemDef {
  id: string;
  label: string;
}

export interface SheetColorMeta {
  colorName: string;
  hex: string;
  headerBgClass: string;
  swatchClass: string;
  accentTextClass: string;
  topStripClass: string;
}

export interface ChecklistRowDef {
  id: string;
  rowNumber: number;
  title: string;
  sheetColor: SheetColorMeta;
  items: ChecklistItemDef[];
}

export interface Physician {
  id: string;
  name: string;
  specialty?: string;
  medicalCode?: string;
  updatedAt: string;
}

export interface AuditRecord {
  id: string;
  patientName: string;
  serialNumber: string;
  dischargeDateJalali: string; // YYYY/MM/DD in Jalali
  dischargeDateISO: string; // YYYY-MM-DD in Gregorian
  ward: string;
  physicianId: string;
  physicianName: string;
  evaluations: Record<string, ItemEvaluation>;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface GitHubSyncConfig {
  mode: 'repo' | 'gist';
  token: string;
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  gistId: string;
  lastSyncedAt?: string;
}

export type DateRangePreset = '1m' | '3m' | '6m' | '12m' | 'all' | 'custom';

export type AnalyticsGroupMode = 'ward' | 'physician';

export interface SyncBundle {
  version: number;
  exportedAt: string;
  records: AuditRecord[];
  physicians: Physician[];
}
