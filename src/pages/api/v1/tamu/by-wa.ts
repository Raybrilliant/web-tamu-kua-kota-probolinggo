import type { APIRoute } from 'astro';
import { remoteApiFetch } from '@/lib/remoteApi';

export const GET: APIRoute = async ({ url }) => {
  const wa = url.searchParams.get('wa') || '';
  if (!wa.trim()) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Parameter nomor WA (wa) wajib disertakan'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const remoteRes = await remoteApiFetch(`/api/v1/tamu/by-wa?wa=${encodeURIComponent(wa.trim())}`);
  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};
