import type { AuditRecord, Physician } from '../types/audit';
import { normalizeSearchText } from './analytics';

export function mergeRecords(
  local: AuditRecord[],
  remote: AuditRecord[]
): AuditRecord[] {
  const map = new Map<string, AuditRecord>();

  for (const r of local) {
    map.set(r.id, r);
  }

  for (const r of remote) {
    const existing = map.get(r.id);
    if (!existing) {
      map.set(r.id, r);
    } else {
      const existingTime = Date.parse(existing.updatedAt) || 0;
      const remoteTime = Date.parse(r.updatedAt) || 0;
      if (remoteTime >= existingTime) {
        map.set(r.id, r);
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    b.dischargeDateISO.localeCompare(a.dischargeDateISO) ||
    b.updatedAt.localeCompare(a.updatedAt)
  );
}

export function mergePhysicians(
  local: Physician[],
  remote: Physician[]
): Physician[] {
  const byNormalizedName = new Map<string, Physician>();

  const upsert = (doc: Physician) => {
    const key = normalizeSearchText(doc.name);
    if (!key) return;
    const existing = byNormalizedName.get(key);
    if (!existing) {
      byNormalizedName.set(key, doc);
    } else {
      const existingTime = Date.parse(existing.updatedAt) || 0;
      const nextTime = Date.parse(doc.updatedAt) || 0;
      if (nextTime >= existingTime) {
        byNormalizedName.set(key, {
          ...existing,
          ...doc,
          specialty: doc.specialty || existing.specialty,
          medicalCode: doc.medicalCode || existing.medicalCode,
        });
      }
    }
  };

  local.forEach(upsert);
  remote.forEach(upsert);

  return Array.from(byNormalizedName.values()).sort((a, b) =>
    a.name.localeCompare(b.name, 'fa')
  );
}

export function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}
