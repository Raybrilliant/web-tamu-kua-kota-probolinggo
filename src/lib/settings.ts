import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

let cache: Record<string, string> | null = null;

function readSettings(): Record<string, string> {
  if (cache) return cache;

  try {
    const parsed = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    cache = parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    cache = {};
  }

  if (!cache) cache = {};
  return cache;
}

export function getSettings(): Record<string, string> {
  return readSettings();
}

export function setSetting(key: string, value: string): void {
  const settings = readSettings();
  settings[key] = value;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${SETTINGS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(settings, null, 2));
  fs.renameSync(tmpFile, SETTINGS_FILE);
}
