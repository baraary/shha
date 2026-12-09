import type { ComboboxOption } from '../components/SearchableCombobox';
import { WARDS } from '../data/checklistSchema';
import type { AuditRecord, Physician } from '../types/audit';
import { toPersianDigits } from './jalali';

export function buildWardOptions(): ComboboxOption[] {
  return WARDS.map((w) => ({ value: w, label: w }));
}

export function formatPhysicianSublabel(doc: {
  specialty?: string;
  medicalCode?: string;
}): string | undefined {
  const parts = [
    doc.specialty ? `تخصص: ${doc.specialty}` : null,
    doc.medicalCode
      ? `نظام پزشکی: ${toPersianDigits(doc.medicalCode)}`
      : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export function buildPhysicianOptions(
  physicians: Physician[],
  records?: AuditRecord[]
): ComboboxOption[] {
  const seenNames = new Set<string>();
  const options: ComboboxOption[] = [];

  for (const doc of physicians) {
    const trimmed = doc.name.trim();
    if (!trimmed || seenNames.has(trimmed)) continue;
    seenNames.add(trimmed);
    options.push({
      value: trimmed,
      label: trimmed,
      sublabel: formatPhysicianSublabel(doc),
    });
  }

  if (records) {
    for (const rec of records) {
      if (rec.deletedAt) continue;
      const trimmed = rec.physicianName.trim();
      if (!trimmed || seenNames.has(trimmed)) continue;
      seenNames.add(trimmed);
      options.push({
        value: trimmed,
        label: trimmed,
      });
    }
  }

  return options;
}
