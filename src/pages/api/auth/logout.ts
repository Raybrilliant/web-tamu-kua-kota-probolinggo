import type { APIRoute } from 'astro';
import { clearAdminSession, getAdminToken, getAdminRefreshToken } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const token = getAdminToken(cookies, request);
  const refreshToken = getAdminRefreshToken(cookies);

  if (token) {
    await remoteApiFetch('/api/v1/auth/logout', {
      method: 'POST',
      token,
      body: refreshToken ? { refreshToken } : {}
    });
  }

  clearAdminSession(cookies);

  const accept = request.headers.get('accept') || '';
  if (accept.includes('application/json') && !accept.includes('text/html')) {
    return new Response(JSON.stringify({ success: true, message: 'Berhasil keluar.', redirectUrl: '/' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store, no-cache, must-revalidate'
      }
    });
  }

  return redirect('/', 302);
};

export const GET: APIRoute = async ({ request, cookies, redirect }) => {
  const token = getAdminToken(cookies, request);
  const refreshToken = getAdminRefreshToken(cookies);

  if (token) {
    await remoteApiFetch('/api/v1/auth/logout', {
      method: 'POST',
      token,
      body: refreshToken ? { refreshToken } : {}
    });
  }

  clearAdminSession(cookies);
  return redirect('/', 302);
};
