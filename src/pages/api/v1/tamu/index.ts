import type { APIRoute } from 'astro';
import { getAdminSession, getAdminToken } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';
import { resolveUserKuaFilter } from '@/lib/wonoasihFilter';

export const GET: APIRoute = async ({ request, url, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Unauthorized. Akses memerlukan otentikasi admin.'
    }), {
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
  const endpoint = `/api/v1/tamu/${qs ? `?${qs}` : ''}`;
  const remoteRes = await remoteApiFetch(endpoint, { token });

  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const token = getAdminToken(cookies, request);
    const contentType = request.headers.get('content-type') || '';

    let body: any = {};
    if (contentType.includes('application/json')) {
      body = await request.json();
    } else if (contentType.includes('multipart/form-data') || contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData();
      body = Object.fromEntries(formData.entries());
    } else {
      const rawText = await request.text();
      try {
        body = JSON.parse(rawText);
      } catch {
        body = {};
      }
    }

    const KUA_SERVICE_MAP: Record<number, { remoteId: number; label: string }> = {
      1: { remoteId: 47, label: '1. Pemeriksaan Dokumen Nikah/Rujuk' },
      2: { remoteId: 47, label: '2. Bimbingan Pernikahan & Keluarga Sakinah' },
      3: { remoteId: 42, label: '3. Pelaksanaan Bimbingan Kemasjidan' },
      4: { remoteId: 42, label: '4. Pelaksanaan Konsultasi Syariah' },
      5: { remoteId: 42, label: '5. Bimbingan & Penerangan Agama Islam' },
      6: { remoteId: 48, label: '6. Bimbingan Zakat dan Wakaf' },
      7: { remoteId: 47, label: '7. Daftar Nikah' }
    };

    const isLainnya = body.keperluanType === 'lainnya';
    const rawLayananId = body.layananId !== undefined && body.layananId !== null ? Number(body.layananId) : 47;
    const mapped = !isLainnya ? KUA_SERVICE_MAP[rawLayananId] : undefined;
    const finalLayananId = isLainnya ? undefined : (mapped ? mapped.remoteId : rawLayananId);
    const finalKeperluanLainnya = body.keperluanLainnya
      ? String(body.keperluanLainnya).trim()
      : (mapped ? mapped.label : '');

    const payload: Record<string, any> = {
      waNumber: String(body.waNumber || body.nohp || '').trim(),
      nama: String(body.nama || '').trim(),
      provinsi: body.provinsi ? String(body.provinsi).trim() : '',
      kota: body.kota ? String(body.kota).trim() : '',
      kua: body.kua !== undefined ? String(body.kua).trim() : '',
      kecamatan: body.kecamatan ? String(body.kecamatan).trim() : '',
      kelurahan: body.kelurahan ? String(body.kelurahan).trim() : '',
      alamat: body.alamat ? String(body.alamat).trim() : '',
      keperluanType: isLainnya ? 'lainnya' : 'layanan',
      ...(finalLayananId !== undefined ? { layananId: finalLayananId } : {}),
      keperluanLainnya: finalKeperluanLainnya,
      asalInstansi: body.asalInstansi ? String(body.asalInstansi).trim() : '',
      fotoUrl: body.fotoUrl ? String(body.fotoUrl) : ''
    };

    const remoteRes = await remoteApiFetch('/api/v1/tamu/', {
      method: 'POST',
      token,
      body: payload
    });

    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Gagal mengirim data buku tamu ke server API'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
