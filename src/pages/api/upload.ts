import type { APIRoute } from 'astro';
import { getAdminToken } from '@/lib/auth';
import { REMOTE_API_BASE } from '@/lib/remoteApi';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const token = getAdminToken(cookies, request);
    const formData = await request.formData();

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${REMOTE_API_BASE}/api/v1/upload/dokumen`, {
      method: 'POST',
      headers,
      body: formData
    });

    const data = await res.json();
    return new Response(JSON.stringify(data), {
      status: res.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Gagal mengunggah dokumen ke server API'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
