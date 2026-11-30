import type { APIRoute } from 'astro';
import { getAdminSession, getAdminToken } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';
import { resolveUserKuaFilter } from '@/lib/wonoasihFilter';

export const GET: APIRoute = async ({ request, url, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const params = new URLSearchParams(url.searchParams);
  const kuaFilter = resolveUserKuaFilter(getAdminSession(cookies));
  if (kuaFilter) {
    params.set('kua', kuaFilter);
  }

  const qs = params.toString();
  const remoteRes = await remoteApiFetch(`/api/v1/pengaduan/${qs ? `?${qs}` : ''}`, { token });
  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    const tipeRaw = String(body.tipe || 'Layanan').trim();
    const tipe = ['Layanan', 'Korupsi', 'Isi Manual'].includes(tipeRaw) ? tipeRaw : 'Layanan';
    const deskripsi = String(body.deskripsi || body.pengaduan || '').trim();
    const kua = body.kua !== undefined ? String(body.kua).trim() : 'KUA Wonoasih';
    const dokumen = Array.isArray(body.dokumen) ? body.dokumen : [];

    if (!deskripsi) {
      return new Response(JSON.stringify({
        success: false,
        message: 'Deskripsi pengaduan wajib diisi'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const remoteRes = await remoteApiFetch('/api/v1/pengaduan/', {
      method: 'POST',
      body: { tipe, deskripsi, kua, dokumen }
    });

    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Gagal mengirim pengaduan'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await request.json();
    const id = body.id;
    if (!id) {
      return new Response(JSON.stringify({ success: false, message: 'ID pengaduan wajib diisi' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const remoteRes = await remoteApiFetch(`/api/v1/pengaduan/${id}`, {
      method: 'PUT',
      token,
      body: {
        status: body.status,
        catatan: body.catatan || body.tanggapan || '',
        message: body.message || body.tanggapan || '',
        kua: body.kua
      }
    });

    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch {
    return new Response(JSON.stringify({ success: false, message: 'Gagal memperbarui pengaduan' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const PATCH = PUT;

export const DELETE: APIRoute = async ({ request, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const body = await request.json();
    const id = body.id;
    if (!id) {
      return new Response(JSON.stringify({ success: false, message: 'ID pengaduan wajib diisi' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const remoteRes = await remoteApiFetch(`/api/v1/pengaduan/${id}`, {
      method: 'DELETE',
      token
    });

    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch {
    return new Response(JSON.stringify({ success: false, message: 'Gagal menghapus pengaduan' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
