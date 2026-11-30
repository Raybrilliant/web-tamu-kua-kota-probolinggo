import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { getAdminSession, isAdminRole } from '@/lib/auth';
import {
  getActiveKuaConfig,
  getBackgroundImageUrl,
  getCustomBackgroundPath,
  getUploadDir,
  isActiveKuaManagedByEnv,
  KUA_LIST,
  resetCustomBackground,
  setActiveKuaConfig,
  setCustomBackgroundFile
} from '@/lib/kuaConfig';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

const MAX_BG_SIZE = 5 * 1024 * 1024; // 5 MB

export const GET: APIRoute = async ({ cookies }) => {
  const admin = getAdminSession(cookies);
  if (!admin) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return new Response(
    JSON.stringify({
      success: true,
      data: {
        activeKua: getActiveKuaConfig(),
        activeKuaManagedByEnv: isActiveKuaManagedByEnv(),
        options: KUA_LIST,
        backgroundUrl: getBackgroundImageUrl(),
        hasCustomBackground: Boolean(getCustomBackgroundPath())
      }
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    }
  );
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const admin = getAdminSession(cookies);
  if (!admin) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const contentType = request.headers.get('content-type') || '';

    // Upload foto background beranda utama (multipart/form-data)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('background');

      if (!(file instanceof File) || file.size === 0) {
        return new Response(JSON.stringify({ success: false, message: 'File foto background wajib dipilih.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }

      const ext = ALLOWED_MIME_EXT[file.type.toLowerCase()];
      if (!ext) {
        return new Response(
          JSON.stringify({ success: false, message: 'Format foto harus JPG, PNG, atau WEBP.' }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      if (file.size > MAX_BG_SIZE) {
        return new Response(
          JSON.stringify({ success: false, message: 'Ukuran foto maksimal 5 MB.' }),
          {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
          }
        );
      }

      const uploadDir = getUploadDir();
      const filename = `bg-kua-${Date.now()}${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(path.join(uploadDir, filename), buffer);

      const url = setCustomBackgroundFile(filename);
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Foto background beranda berhasil diperbarui!',
          data: { backgroundUrl: url }
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    // JSON request: ubah KUA aktif atau reset background
    const body = await request.json();

    if (body.action === 'reset-background') {
      resetCustomBackground();
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Background beranda berhasil dikembalikan ke default.',
          data: { backgroundUrl: getBackgroundImageUrl() }
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    if (isActiveKuaManagedByEnv()) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'KUA aktif dikelola lewat environment ACTIVE_KUA. Ubah variabel tersebut di environment deployment.'
        }),
        {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    if (!isAdminRole(admin)) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Hanya Admin atau Super Admin yang dapat mengubah KUA aktif.'
        }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const requestedKua = String(body.kua || '').trim();
    const isValid = KUA_LIST.some((k) => k.value === requestedKua);

    if (!isValid) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Pilihan KUA tidak valid. Pilih salah satu dari 5 KUA Kota Probolinggo.'
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }

    const updated = setActiveKuaConfig(requestedKua);
    return new Response(
      JSON.stringify({
        success: true,
        message: `Identitas portal berhasil diubah ke ${updated.fullLabel}!`,
        data: updated
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  } catch {
    return new Response(JSON.stringify({ success: false, message: 'Gagal menyimpan pengaturan.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
