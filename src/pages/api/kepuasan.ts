import type { APIRoute } from 'astro';
import { getAdminSession, getAdminToken } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';
import { resolveUserKuaFilter } from '@/lib/wonoasihFilter';

export const GET: APIRoute = async ({ request, url, cookies }) => {
  const action = url.searchParams.get('action');

  if (action === 'form') {
    const surveyType = url.searchParams.get('surveyType') || 'SPKP';
    const ticketId = url.searchParams.get('ticketId') || '';
    if (!ticketId.trim()) {
      return new Response(JSON.stringify({ success: false, message: 'Nomor tiket wajib diisi' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    const remoteRes = await remoteApiFetch(
      `/api/v1/survei/form/${encodeURIComponent(surveyType)}/${encodeURIComponent(ticketId.trim())}`
    );
    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (action === 'averages') {
    const surveyType = url.searchParams.get('surveyType') || 'SPKP';
    const remoteRes = await remoteApiFetch(`/api/v1/survei/public/averages?surveyType=${encodeURIComponent(surveyType)}`);
    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Admin: ambil daftar hasil survei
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
  const remoteRes = await remoteApiFetch(`/api/v1/survei/responses${qs ? `?${qs}` : ''}`, { token });
  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();

    const payload = {
      surveyType: body.surveyType === 'SPAK' ? 'SPAK' : 'SPKP',
      ticketId: String(body.ticketId || '').trim(),
      pendidikanTerakhir: Number(body.pendidikanTerakhir || 4),
      usia: Number(body.usia || 25),
      jenisPekerjaan: Number(body.jenisPekerjaan || 3),
      disabilitas: body.disabilitas !== undefined ? String(body.disabilitas) : '',
      kritikSaran: body.kritikSaran ? String(body.kritikSaran).trim() : '',
      kepercayaanPusat: Number(body.kepercayaanPusat || 8),
      kepercayaanDaerah: Number(body.kepercayaanDaerah || 8),
      penilaianPetugas: body.penilaianPetugas === 'TIDAK_PUAS' ? 'TIDAK_PUAS' : 'PUAS',
      answers: Array.isArray(body.answers) ? body.answers : []
    };

    const remoteRes = await remoteApiFetch('/api/v1/survei/submit', {
      method: 'POST',
      body: payload
    });

    return new Response(JSON.stringify(remoteRes.data), {
      status: remoteRes.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Gagal mengirim jawaban survei kepuasan'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
