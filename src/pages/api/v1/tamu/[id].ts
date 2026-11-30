import type { APIRoute } from 'astro';
import { getAdminToken } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';

export const PATCH: APIRoute = async ({ params, request, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const body = await request.json();
  const remoteRes = await remoteApiFetch(`/api/v1/tamu/${params.id}`, {
    method: 'PATCH',
    token,
    body
  });

  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};

export const DELETE: APIRoute = async ({ params, request, cookies }) => {
  const token = getAdminToken(cookies, request);
  if (!token) {
    return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const remoteRes = await remoteApiFetch(`/api/v1/tamu/${params.id}`, {
    method: 'DELETE',
    token
  });

  return new Response(JSON.stringify(remoteRes.data), {
    status: remoteRes.status,
    headers: { 'Content-Type': 'application/json' }
  });
};
