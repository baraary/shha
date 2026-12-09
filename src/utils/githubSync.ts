import type {
  AuditRecord,
  GitHubSyncConfig,
  Physician,
  SyncBundle,
} from '../types/audit';
import {
  decodeBase64Utf8,
  encodeBase64Utf8,
  mergePhysicians,
  mergeRecords,
} from './sync';

const GIST_FILENAME = 'hospital-medical-audits.json';

export interface SyncResult {
  records: AuditRecord[];
  physicians: Physician[];
  updatedConfig: GitHubSyncConfig;
  message: string;
}

function buildBundle(records: AuditRecord[], physicians: Physician[]): SyncBundle {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    records,
    physicians,
  };
}

function parseBundle(rawText: string): {
  records: AuditRecord[];
  physicians: Physician[];
} {
  const parsed = JSON.parse(rawText) as Partial<SyncBundle>;
  return {
    records: Array.isArray(parsed.records) ? parsed.records : [],
    physicians: Array.isArray(parsed.physicians) ? parsed.physicians : [],
  };
}

async function syncViaGist(
  config: GitHubSyncConfig,
  localRecords: AuditRecord[],
  localPhysicians: Physician[]
): Promise<SyncResult> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.token.trim()}`,
    'Content-Type': 'application/json',
  };

  let remoteRecords: AuditRecord[] = [];
  let remotePhysicians: Physician[] = [];
  let gistId = config.gistId.trim();

  if (gistId) {
    const res = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers,
    });
    if (!res.ok) {
      throw new Error(`خطا در خواندن Gist از گیت‌هاب (کد ${res.status})`);
    }
    const data = (await res.json()) as {
      files?: Record<string, { content?: string }>;
    };
    const file =
      data.files?.[GIST_FILENAME] ?? Object.values(data.files ?? {})[0];
    if (file?.content) {
      const parsed = parseBundle(file.content);
      remoteRecords = parsed.records;
      remotePhysicians = parsed.physicians;
    }
  }

  const mergedRecords = mergeRecords(localRecords, remoteRecords);
  const mergedPhysicians = mergePhysicians(localPhysicians, remotePhysicians);
  const bundle = JSON.stringify(
    buildBundle(mergedRecords, mergedPhysicians),
    null,
    2
  );

  if (gistId) {
    const patchRes = await fetch(`https://api.github.com/gists/${gistId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        description: 'سامانه ارزیابی کمی پرونده‌های پزشکی بیمارستان - همگام‌سازی',
        files: {
          [GIST_FILENAME]: { content: bundle },
        },
      }),
    });
    if (!patchRes.ok) {
      throw new Error(`خطا در ذخیره Gist در گیت‌هاب (کد ${patchRes.status})`);
    }
  } else {
    const createRes = await fetch('https://api.github.com/gists', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        description: 'سامانه ارزیابی کمی پرونده‌های پزشکی بیمارستان - همگام‌سازی',
        public: false,
        files: {
          [GIST_FILENAME]: { content: bundle },
        },
      }),
    });
    if (!createRes.ok) {
      throw new Error(`خطا در ایجاد Gist جدید در گیت‌هاب (کد ${createRes.status})`);
    }
    const created = (await createRes.json()) as { id: string };
    gistId = created.id;
  }

  const now = new Date().toISOString();
  return {
    records: mergedRecords,
    physicians: mergedPhysicians,
    updatedConfig: {
      ...config,
      gistId,
      lastSyncedAt: now,
    },
    message: 'همگام‌سازی با Gist خصوصی گیت‌هاب با موفقیت انجام شد.',
  };
}

async function syncViaRepo(
  config: GitHubSyncConfig,
  localRecords: AuditRecord[],
  localPhysicians: Physician[]
): Promise<SyncResult> {
  const owner = config.owner.trim();
  const repo = config.repo.trim();
  const branch = config.branch.trim() || 'main';
  const filePath = config.filePath.trim().replace(/^\/+/, '');

  if (!owner || !repo || !filePath) {
    throw new Error('نام کاربری مالک، نام مخزن و مسیر فایل در مخزن الزامی است.');
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.token.trim()}`,
    'Content-Type': 'application/json',
  };

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(repo)}/contents/${filePath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

  let remoteRecords: AuditRecord[] = [];
  let remotePhysicians: Physician[] = [];
  let sha: string | undefined;

  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    headers,
  });

  if (getRes.ok) {
    const fileObj = (await getRes.json()) as { sha?: string; content?: string };
    sha = fileObj.sha;
    if (fileObj.content) {
      const decoded = decodeBase64Utf8(fileObj.content);
      const parsed = parseBundle(decoded);
      remoteRecords = parsed.records;
      remotePhysicians = parsed.physicians;
    }
  } else if (getRes.status !== 404) {
    throw new Error(`خطا در خواندن فایل از مخزن گیت‌هاب (کد ${getRes.status})`);
  }

  const mergedRecords = mergeRecords(localRecords, remoteRecords);
  const mergedPhysicians = mergePhysicians(localPhysicians, remotePhysicians);
  const bundleStr = JSON.stringify(
    buildBundle(mergedRecords, mergedPhysicians),
    null,
    2
  );

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      message: `همگام‌سازی پرونده‌های ارزیابی کمی (${new Date().toISOString()})`,
      content: encodeBase64Utf8(bundleStr),
      branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!putRes.ok) {
    throw new Error(`خطا در ثبت تغییرات در مخزن گیت‌هاب (کد ${putRes.status})`);
  }

  const now = new Date().toISOString();
  return {
    records: mergedRecords,
    physicians: mergedPhysicians,
    updatedConfig: {
      ...config,
      lastSyncedAt: now,
    },
    message: 'همگام‌سازی با مخزن گیت‌هاب با موفقیت انجام شد.',
  };
}

export async function syncWithGitHub(
  config: GitHubSyncConfig,
  localRecords: AuditRecord[],
  localPhysicians: Physician[]
): Promise<SyncResult> {
  if (!navigator.onLine) {
    throw new Error('دستگاه در حالت آفلاین است. همگام‌سازی پس از اتصال به اینترنت امکان‌پذیر است.');
  }
  if (!config.token.trim()) {
    throw new Error('لطفاً ابتدا توکن دسترسی گیت‌هاب (Personal Access Token) را وارد کنید.');
  }
  if (config.mode === 'repo') {
    return syncViaRepo(config, localRecords, localPhysicians);
  }
  return syncViaGist(config, localRecords, localPhysicians);
}
