import { isAdminRole, type AdminSessionUser } from './auth';
import { getActiveKuaConfig, matchKuaOption } from './kuaConfig';

/**
 * Menentukan parameter filter `kua` untuk API berdasarkan kecamatan/unit user yang login.
 * - Admin/super admin → null (semua 5 KUA).
 * - HUMAS dengan kecamatan KUA → hanya data KUA tersebut.
 * - User tanpa info wilayah lainnya → fallback ke KUA aktif di Pengaturan.
 */
export function resolveUserKuaFilter(user: AdminSessionUser | null): string | null {
  if (!user) return null;
  if (isAdminRole(user)) return null;

  const matched = matchKuaOption(`${user.kecamatan || ''} ${user.unit || ''}`);
  if (matched) return matched.value;

  return getActiveKuaConfig().value;
}
