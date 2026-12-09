import { INITIAL_PHYSICIANS } from '../data/checklistSchema';
import { INITIAL_SEED_RECORDS } from '../data/seedRecords';
import type { AuditRecord, GitHubSyncConfig, Physician } from '../types/audit';

const DB_NAME = 'hospital_audit_offline_db';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

const RECORDS_KEY = 'audit_records_v1';
const PHYSICIANS_KEY = 'physicians_v1';
const GITHUB_CONFIG_KEY = 'github_sync_config_v1';
const INITIALIZED_FLAG_KEY = 'hospital_audit_initialized_v1';

const DEFAULT_GITHUB_CONFIG: GitHubSyncConfig = {
  mode: 'gist',
  token: '',
  owner: '',
  repo: '',
  branch: 'main',
  filePath: 'data/hospital-audits.json',
  gistId: '',
};

function normalizeLegacyRecord(raw: Record<string, unknown>): AuditRecord {
  const serial =
    typeof raw.serialNumber === 'string' && raw.serialNumber.trim()
      ? raw.serialNumber
      : typeof raw.recordNumber === 'string' && raw.recordNumber.trim()
      ? raw.recordNumber
      : '';
  return {
    id: String(raw.id ?? ''),
    patientName: String(raw.patientName ?? ''),
    serialNumber: serial,
    dischargeDateJalali: String(raw.dischargeDateJalali ?? ''),
    dischargeDateISO: String(raw.dischargeDateISO ?? ''),
    ward: String(raw.ward ?? ''),
    physicianId: String(raw.physicianId ?? ''),
    physicianName: String(raw.physicianName ?? ''),
    evaluations: (raw.evaluations as AuditRecord['evaluations']) ?? {},
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    deletedAt: (raw.deletedAt as string | null | undefined) ?? null,
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback handled by localStorage
  }
}

function lsGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function lsSet<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export async function loadInitialData(): Promise<{
  records: AuditRecord[];
  physicians: Physician[];
  githubConfig: GitHubSyncConfig;
}> {
  const initialized =
    lsGet<boolean>(INITIALIZED_FLAG_KEY) ??
    (await idbGet<boolean>(INITIALIZED_FLAG_KEY));

  let rawRecords =
    (await idbGet<Record<string, unknown>[]>(RECORDS_KEY)) ??
    lsGet<Record<string, unknown>[]>(RECORDS_KEY);
  let physicians =
    (await idbGet<Physician[]>(PHYSICIANS_KEY)) ??
    lsGet<Physician[]>(PHYSICIANS_KEY);

  let records: AuditRecord[];
  if (!initialized && !rawRecords) {
    records = INITIAL_SEED_RECORDS;
    await saveRecords(records);
  } else {
    records = (rawRecords ?? []).map(normalizeLegacyRecord);
  }

  if (!initialized && !physicians) {
    physicians = INITIAL_PHYSICIANS;
    await savePhysicians(physicians);
  }
  if (!initialized) {
    lsSet(INITIALIZED_FLAG_KEY, true);
    await idbSet(INITIALIZED_FLAG_KEY, true);
  }

  const githubConfig =
    lsGet<GitHubSyncConfig>(GITHUB_CONFIG_KEY) ??
    (await idbGet<GitHubSyncConfig>(GITHUB_CONFIG_KEY)) ??
    DEFAULT_GITHUB_CONFIG;

  return {
    records,
    physicians: physicians ?? INITIAL_PHYSICIANS,
    githubConfig: { ...DEFAULT_GITHUB_CONFIG, ...githubConfig },
  };
}

export async function saveRecords(records: AuditRecord[]): Promise<void> {
  lsSet(RECORDS_KEY, records);
  await idbSet(RECORDS_KEY, records);
}

export async function savePhysicians(physicians: Physician[]): Promise<void> {
  lsSet(PHYSICIANS_KEY, physicians);
  await idbSet(PHYSICIANS_KEY, physicians);
}

export async function saveGitHubConfig(config: GitHubSyncConfig): Promise<void> {
  lsSet(GITHUB_CONFIG_KEY, config);
  await idbSet(GITHUB_CONFIG_KEY, config);
}
