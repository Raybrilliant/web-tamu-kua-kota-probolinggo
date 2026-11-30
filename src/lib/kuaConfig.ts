import fs from 'node:fs';
import path from 'node:path';
import { getSettings, setSetting } from './settings';

const UPLOAD_DIR = path.join(process.cwd(), 'data', 'uploads');

export interface KuaOption {
  value: string;
  kecamatan: string;
  shortLabel: string;
  fullLabel: string;
}

export const KUA_LIST: KuaOption[] = [
  {
    value: 'KUA Wonoasih',
    kecamatan: 'Wonoasih',
    shortLabel: 'KUA Kec. Wonoasih',
    fullLabel: 'KUA Kecamatan Wonoasih'
  },
  {
    value: 'KUA Kedopok',
    kecamatan: 'Kedopok',
    shortLabel: 'KUA Kec. Kedopok',
    fullLabel: 'KUA Kecamatan Kedopok'
  },
  {
    value: 'KUA Kanigaran',
    kecamatan: 'Kanigaran',
    shortLabel: 'KUA Kec. Kanigaran',
    fullLabel: 'KUA Kecamatan Kanigaran'
  },
  {
    value: 'KUA Kademangan',
    kecamatan: 'Kademangan',
    shortLabel: 'KUA Kec. Kademangan',
    fullLabel: 'KUA Kecamatan Kademangan'
  },
  {
    value: 'KUA Mayangan',
    kecamatan: 'Mayangan',
    shortLabel: 'KUA Kec. Mayangan',
    fullLabel: 'KUA Kecamatan Mayangan'
  }
];

export function matchKuaOption(input?: string | null): KuaOption | null {
  const normalized = String(input || '').trim().toLowerCase();
  if (!normalized) return null;

  return (
    KUA_LIST.find(
      (k) =>
        k.value.toLowerCase() === normalized ||
        k.kecamatan.toLowerCase() === normalized ||
        normalized.includes(k.kecamatan.toLowerCase())
    ) || null
  );
}

export function findKuaOption(input?: string | null): KuaOption {
  return matchKuaOption(input) || KUA_LIST[0];
}

export function isKuaValue(value: string): boolean {
  return KUA_LIST.some((k) => k.value === value);
}

/**
 * KUA dari environment (mis. .env / environment Dokploy).
 * Jika diisi, nilai ini mengalahkan pengaturan KUA di panel admin.
 */
export function getEnvActiveKua(): KuaOption | null {
  return matchKuaOption(process.env.ACTIVE_KUA || process.env.KUA_ACTIVE || '');
}

export function isActiveKuaManagedByEnv(): boolean {
  return Boolean(getEnvActiveKua());
}

export function getActiveKuaConfig(): KuaOption {
  const envKua = getEnvActiveKua();
  if (envKua) return envKua;

  try {
    const settings = getSettings();
    return findKuaOption(settings.active_kua || settings.instansi || 'KUA Wonoasih');
  } catch {
    return KUA_LIST[0];
  }
}

export function setActiveKuaConfig(kuaValue: string): KuaOption {
  const option = findKuaOption(kuaValue);
  setSetting('active_kua', option.value);
  setSetting('instansi', option.fullLabel);
  return option;
}

export function getUploadDir(): string {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
  return UPLOAD_DIR;
}

export function getCustomBackgroundPath(): string | null {
  try {
    const settings = getSettings();
    const filename = String(settings.bg_image_file || '').trim();
    if (!filename) return null;
    const safeName = path.basename(filename);
    const fullPath = path.join(UPLOAD_DIR, safeName);
    return fs.existsSync(fullPath) ? fullPath : null;
  } catch {
    return null;
  }
}

export function getBackgroundImageUrl(): string {
  try {
    const customPath = getCustomBackgroundPath();
    if (customPath) {
      const settings = getSettings();
      const ver = settings.bg_image_updated_at || '1';
      return `/api/background?v=${encodeURIComponent(ver)}`;
    }
  } catch {}
  return '/bg-kua.jpg?v=3';
}

export function setCustomBackgroundFile(filename: string): string {
  const oldPath = getCustomBackgroundPath();
  if (oldPath && path.basename(oldPath) !== filename) {
    try {
      fs.unlinkSync(oldPath);
    } catch {}
  }
  const version = String(Date.now());
  setSetting('bg_image_file', filename);
  setSetting('bg_image_updated_at', version);
  return `/api/background?v=${version}`;
}

export function resetCustomBackground(): void {
  const oldPath = getCustomBackgroundPath();
  if (oldPath) {
    try {
      fs.unlinkSync(oldPath);
    } catch {}
  }
  setSetting('bg_image_file', '');
  setSetting('bg_image_updated_at', '');
}
