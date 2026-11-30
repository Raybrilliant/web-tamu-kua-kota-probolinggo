interface RateLimitEntry {
  count: number;
  resetAt: number;
  blockedUntil?: number;
}

// Penyimpanan in-memory per IP
const loginAttempts = new Map<string, RateLimitEntry>();
const submissionLimits = new Map<string, RateLimitEntry>();

// Pembersihan berkala setiap 5 menit
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of loginAttempts.entries()) {
    if (entry.resetAt < now && (!entry.blockedUntil || entry.blockedUntil < now)) {
      loginAttempts.delete(ip);
    }
  }
  for (const [ip, entry] of submissionLimits.entries()) {
    if (entry.resetAt < now) {
      submissionLimits.delete(ip);
    }
  }
}, 5 * 60 * 1000);

/**
 * Cek pembatasan percobaan login (Maks 5 kali gagal per 15 menit)
 */
export function checkLoginRateLimit(ip: string): { allowed: boolean; remainingAttempts: number; retryAfterSeconds: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);

  if (!entry) {
    return { allowed: true, remainingAttempts: 5, retryAfterSeconds: 0 };
  }

  // Jika sedang diblokir
  if (entry.blockedUntil && entry.blockedUntil > now) {
    const retryAfter = Math.ceil((entry.blockedUntil - now) / 1000);
    return { allowed: false, remainingAttempts: 0, retryAfterSeconds: retryAfter };
  }

  // Jika periode reset sudah lewat
  if (entry.resetAt < now) {
    loginAttempts.delete(ip);
    return { allowed: true, remainingAttempts: 5, retryAfterSeconds: 0 };
  }

  const remaining = Math.max(0, 5 - entry.count);
  return { allowed: remaining > 0, remainingAttempts: remaining, retryAfterSeconds: 0 };
}

/**
 * Catat percobaan login yang gagal
 */
export function recordFailedLogin(ip: string): { blocked: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15 menit
  const maxAttempts = 5;

  let entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    entry = { count: 1, resetAt: now + windowMs };
    loginAttempts.set(ip, entry);
    return { blocked: false, retryAfterSeconds: 0 };
  }

  entry.count += 1;

  if (entry.count >= maxAttempts) {
    // Blokir selama 15 menit
    entry.blockedUntil = now + windowMs;
    const retryAfter = Math.ceil(windowMs / 1000);
    return { blocked: true, retryAfterSeconds: retryAfter };
  }

  return { blocked: false, retryAfterSeconds: 0 };
}

/**
 * Reset catatan login saat admin berhasil masuk
 */
export function resetLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

/**
 * Cek batas pengiriman formulir publik (Maks 10 pengiriman per menit per IP)
 */
export function checkSubmissionRateLimit(ip: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 menit
  const maxRequests = 10;

  let entry = submissionLimits.get(ip);
  if (!entry || entry.resetAt < now) {
    entry = { count: 1, resetAt: now + windowMs };
    submissionLimits.set(ip, entry);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= maxRequests) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, retryAfterSeconds: retryAfter };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}
