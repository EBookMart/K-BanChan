import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export interface ContentHashRecord {
  contentHash: string;
  excelModifiedDate: string;
  modifiedDate: string;
}

export type ContentHashStore = Record<string, ContentHashRecord>;

const HASH_FILE_PATH = path.join(process.cwd(), 'data/generated/content_hashes.json');

/** 한국 표준시(KST) 기준 빌드 날짜 (YYYY-MM-DD) */
export function getBuildDateKst(): string {
  const override = process.env.CONTENT_BUILD_DATE;
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) {
    return override;
  }
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(stableStringify).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  const entries = keys
    .filter((k) => obj[k] !== undefined)
    .map((k) => JSON.stringify(k) + ':' + stableStringify(obj[k]));
  return '{' + entries.join(',') + '}';
}

export function computeContentHash(payload: unknown): string {
  return crypto.createHash('sha256').update(stableStringify(payload)).digest('hex');
}

export function loadContentHashStore(): ContentHashStore {
  if (!fs.existsSync(HASH_FILE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(HASH_FILE_PATH, 'utf-8')) as ContentHashStore;
  } catch {
    return {};
  }
}

export function saveContentHashStore(store: ContentHashStore): void {
  const sorted: ContentHashStore = {};
  for (const key of Object.keys(store).sort()) {
    sorted[key] = store[key];
  }
  const dir = path.dirname(HASH_FILE_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(HASH_FILE_PATH, JSON.stringify(sorted, null, 2) + '\n', 'utf-8');
}

export function normalizeDateStr(val: unknown): string {
  if (val === undefined || val === null || val === '') return '';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(val);
  }
  const s = String(val).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

/**
 * 항목의 공개 콘텐츠 해시를 이전 빌드 기록과 비교해 modified_date를 결정합니다.
 * 우선순위:
 * 1) 사람이 엑셀 modified_date 칸을 직접 수정한 경우 -> 엑셀 값 우선
 * 2) 최초 기록 -> 엑셀 값 > defaultDate > 빌드 날짜(KST)
 * 3) 기존 기록 존재 & 엑셀 날짜 미변경 -> 해시 변경 시 빌드 날짜(KST), 동일 시 기존 날짜 유지
 */
export function resolveModifiedDate(params: {
  store: ContentHashStore;
  key: string;
  payload: unknown;
  excelModifiedDate?: unknown;
  defaultDate?: string;
  buildDate?: string;
}): { modifiedDate: string; changed: boolean } {
  const today = params.buildDate || getBuildDateKst();
  const excelDate = normalizeDateStr(params.excelModifiedDate);
  const contentHash = computeContentHash(params.payload);
  const prev = params.store[params.key];

  let modifiedDate: string;
  let changed = false;

  if (!prev) {
    modifiedDate = excelDate || params.defaultDate || today;
    changed = true;
  } else if (excelDate && excelDate !== prev.excelModifiedDate) {
    modifiedDate = excelDate;
    changed = modifiedDate !== prev.modifiedDate || contentHash !== prev.contentHash;
  } else if (contentHash !== prev.contentHash) {
    modifiedDate = today;
    changed = true;
  } else {
    modifiedDate = prev.modifiedDate || excelDate || params.defaultDate || today;
    changed = false;
  }

  params.store[params.key] = {
    contentHash,
    excelModifiedDate: excelDate,
    modifiedDate,
  };

  return { modifiedDate, changed };
}
