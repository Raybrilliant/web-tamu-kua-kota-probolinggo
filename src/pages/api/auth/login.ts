import type { APIRoute } from 'astro';
import { setRemoteAuthSession } from '@/lib/auth';
import { remoteApiFetch } from '@/lib/remoteApi';
import { checkLoginRateLimit, recordFailedLogin, resetLoginAttempts } from '@/lib/rateLimiter';
import { getClientIp } from '@/lib/security';

export const POST: APIRoute = async ({ request, cookies }) => {
  const ip = getClientIp(request);
  const rateLimit = checkLoginRateLimit(ip);
  if (!rateLimit.allowed) {
    return new Response(JSON.stringify({
      success: false,
      message: `Terlalu banyak percobaan login. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`
    }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(rateLimit.retryAfterSeconds) }
    });
  }

  try {
    const body = await request.json();
    const rawNip = String(body.nip || body.username || '').trim();
    const nip = rawNip.replace(/\s+/g, '');
    const password = String(body.password || '');

    if (!nip || !password) {
      return new Response(JSON.stringify({
        success: false,
        message: 'NIP / Username dan Password wajib diisi!'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const remoteRes = await remoteApiFetch('/api/v1/auth/login', {
      method: 'POST',
      body: { nip, password }
    });

    if (!remoteRes.ok || !remoteRes.data?.success || !remoteRes.data?.token) {
      recordFailedLogin(ip);
      return new Response(JSON.stringify({
        success: false,
        message: remoteRes.data?.message || 'NIP atau Password salah!'
      }), {
        status: remoteRes.status || 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const { token, refreshToken, expiresIn, user } = remoteRes.data;

    // Validasi Role & Kecamatan:
    // Hanya role 'humas' dari salah satu 5 kecamatan KUA Kota Probolinggo, 'admin', atau 'super_admin' yang diizinkan masuk
    const role = String(user?.role || '').toLowerCase().trim();
    const kecamatan = String(user?.kecamatan || '').toLowerCase().trim();
    const allowedKecamatans = ['wonoasih', 'kanigaran', 'mayangan', 'kademangan', 'kedopok'];
    const isAdminOrSuperAdmin = role === 'admin' || role === 'super_admin' || role === 'superadmin';
    const isHumasKua = role === 'humas' && allowedKecamatans.some((k) => kecamatan.includes(k));

    if (!isAdminOrSuperAdmin && !isHumasKua) {
      recordFailedLogin(ip);
      return new Response(JSON.stringify({
        success: false,
        message: 'Akses ditolak. Hanya role HUMAS KUA Kota Probolinggo, Admin, atau Superadmin yang dapat login.'
      }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    resetLoginAttempts(ip);

    setRemoteAuthSession(cookies, {
      token,
      refreshToken,
      expiresIn,
      user
    });

    return new Response(JSON.stringify({
      success: true,
      message: 'Login berhasil!',
      token,
      admin: {
        id: user?.id,
        nip: user?.nip,
        username: user?.nip || user?.username,
        nama: user?.nama || user?.name || 'Admin Kemenag',
        avatar: user?.avatar || null,
        unit: user?.unit || user?.unitKerja || user?.satker || null,
        kecamatan: user?.kecamatan || null,
        role: user?.role || 'Administrator'
      }
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      message: 'Terjadi kesalahan server: ' + (error?.message || 'Unknown error')
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
