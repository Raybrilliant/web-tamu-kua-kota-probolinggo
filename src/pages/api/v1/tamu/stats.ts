import type { APIRoute } from 'astro';
import { remoteApiFetch } from '@/lib/remoteApi';

export const GET: APIRoute = async () => {
  const remoteRes = await remoteApiFetch('/api/v1/tamu/stats');
  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};
