import { defineMiddleware } from 'astro:middleware';
import { ensureFreshAdminSession, getAdminSession } from '@/lib/auth';

/**
 * Middleware Keamanan Utama SI-TERPADU KUA Kota Probolinggo
 * - Memproteksi rute Admin & API tertutup
 * - Menyembunyikan identitas teknologi / bahasa pemrograman
 * - Menginjeksi HTTP Security Headers ketat
 * - Membatasi akses publik hanya ke halaman yang diperbolehkan
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const { url, request, cookies } = context;
  const pathname = url.pathname;

  // 1. BLOKIR PERCOBAAN AKSES BERKAS SENSITIF & DIRECTORY TRAVERSAL
  const sensitivePatterns = [
    /\/\./,                   // Berkas tersembunyi seperti .env, .git
    /\.(db|sqlite|sql|bak|conf|config|env|log|yaml|yml|lock)$/i,
    /\.\./,                   // Path traversal ..
    /^\/data(\/|$)/i,         // Direktori database internal
    /^\/src(\/|$)/i           // Direktori source code
  ];

  for (const pattern of sensitivePatterns) {
    if (pattern.test(pathname)) {
      return new Response('Not Found', { status: 404 });
    }
  }

  // Cegah listing direktori /uploads/ tanpa nama file spesifik
  if (pathname === '/uploads' || pathname === '/uploads/') {
    return new Response('Not Found', { status: 404 });
  }

  // 2. PERBARUI ACCESS TOKEN API KEMENAG (berlaku 15 menit) DENGAN REFRESH TOKEN
  if (!pathname.startsWith('/api/auth/')) {
    await ensureFreshAdminSession(cookies);
  }

  // 3. PEMBATASAN AKSES RUTE ADMIN (ROLE-BASED ACCESS CONTROL)
  const isAdminRoute = pathname.startsWith('/admin');
  const isAdminApi = pathname.startsWith('/api/admin');

  if (isAdminRoute || isAdminApi) {
    const admin = getAdminSession(cookies);
    if (!admin) {
      if (isAdminApi) {
        return new Response(JSON.stringify({ 
          success: false, 
          message: 'Akses ditolak. Silakan login sebagai administrator.' 
        }), {
          status: 401,
          headers: { 
            'Content-Type': 'application/json',
            'Server': 'WebServer',
            'X-Content-Type-Options': 'nosniff'
          }
        });
      }
      // Redirect halaman admin ke /login
      return context.redirect('/login');
    }
  }

  // 4. PEMBATASAN METHOD PADA API PUBLIK
  // Publik hanya boleh POST ke formulir keperluan & pengaduan
  if (pathname === '/api/pengaduan' && request.method !== 'POST') {
    const admin = getAdminSession(cookies);
    // Jika bukan admin yang memanggil GET/DELETE/PATCH, tolak
    if (!admin) {
      return new Response(JSON.stringify({ 
        success: false, 
        message: 'Metode HTTP tidak diizinkan untuk publik.' 
      }), {
        status: 405,
        headers: { 
          'Content-Type': 'application/json',
          'Server': 'WebServer',
          'X-Content-Type-Options': 'nosniff'
        }
      });
    }
  }

  // 5. JALANKAN REQUEST
  const response = await next();

  // 6. PENYEMBUNYIAN TEKNOLOGI & INJEKSI SECURITY HEADERS KETAT
  // Menghapus header yang membocorkan teknologi framework/bahasa pemrograman
  response.headers.delete('x-powered-by');
  response.headers.delete('x-astro-version');
  response.headers.delete('x-node-version');
  
  // Samarkan identitas server
  response.headers.set('Server', 'WebServer');

  // Injeksi header keamanan standar industri
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'SAMEORIGIN');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // Content Security Policy (CSP) untuk mencegah XSS & injeksi kode berbahaya
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net data:",
    "img-src 'self' data: blob: https://lh3.googleusercontent.com https://ui-avatars.com",
    "connect-src 'self'",
    "frame-ancestors 'self'"
  ].join('; ');
  
  response.headers.set('Content-Security-Policy', csp);

  // Cegah caching browser pada halaman admin, login, dan logout
  if (pathname.startsWith('/admin') || pathname === '/login' || pathname.startsWith('/api/auth/')) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    response.headers.set('Pragma', 'no-cache');
    response.headers.set('Expires', '0');
  }

  return response;
});
