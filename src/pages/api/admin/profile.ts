import type { APIRoute } from 'astro';
import { getAdminSession, getAdminToken, updateSessionUser } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';
import { setSetting } from '@/lib/settings';
import { sanitizeString, validateBase64Image } from '@/lib/security';

export const POST: APIRoute = async ({ request, cookies }) => {
  const admin = getAdminSession(cookies);
  if (!admin) {
    return new Response(JSON.stringify({ success: false, message: 'Akses tidak diizinkan.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Sesi API tidak ditemukan. Silakan login ulang.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const { nama, avatar, newPassword } = await request.json();
    if (!nama || String(nama).trim() === '') {
      return new Response(JSON.stringify({ success: false, message: 'Nama tidak boleh kosong' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const cleanNama = sanitizeString(nama, 100);

    // Validasi foto profil yang diunggah (Base64)
    let finalAvatar: string | undefined = undefined;
    if (avatar && typeof avatar === 'string' && avatar.trim() !== '') {
      if (avatar.startsWith('data:image/')) {
        const check = validateBase64Image(avatar);
        if (!check.valid) {
          return new Response(JSON.stringify({ success: false, message: check.error || 'Format gambar tidak valid.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        finalAvatar = avatar;
      } else if (avatar.startsWith('http://') || avatar.startsWith('https://')) {
        finalAvatar = sanitizeString(avatar, 500);
      }
    }

    const cleanPassword = newPassword && String(newPassword).trim() !== '' ? String(newPassword).trim() : undefined;

    const remoteRes = await remoteApiFetch(`/api/v1/users/${encodeURIComponent(String(admin.id))}`, {
      method: 'PATCH',
      token,
      body: {
        nama: cleanNama,
        ...(cleanPassword ? { password: cleanPassword } : {})
      }
    });

    if (!remoteRes.ok || remoteRes.data?.success === false) {
      return new Response(
        JSON.stringify({
          success: false,
          message: remoteRes.data?.message || 'Gagal memperbarui profil ke server Kemenag.'
        }),
        {
          status: remoteRes.status || 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // Avatar tidak didukung PATCH /users, simpan di penyimpanan pengaturan JSON.
    if (finalAvatar) {
      setSetting(`avatar_${admin.id}`, finalAvatar);
    }

    updateSessionUser(cookies, {
      nama: cleanNama,
      ...(finalAvatar ? { avatar: finalAvatar } : {})
    });

    return new Response(JSON.stringify({ success: true, message: 'Profil admin berhasil diperbarui!' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch {
    return new Response(JSON.stringify({ success: false, message: 'Terjadi kesalahan sistem saat memperbarui profil admin.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
