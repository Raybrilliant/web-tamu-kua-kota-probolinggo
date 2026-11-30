/**
 * Sanitasi string untuk mencegah XSS & injeksi tag HTML berbahaya
 */
export function sanitizeString(input: unknown, maxLength: number = 255): string {
  if (typeof input !== 'string') return '';

  let sanitized = input
    .trim()
    // Hapus script tags dan tag HTML mencurigakan
    .replace(/<[^>]*>/g, '')
    // Hapus karakter null byte
    .replace(/\0/g, '')
    // Konversi entitas dasar
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (sanitized.length > maxLength) {
    sanitized = sanitized.slice(0, maxLength);
  }

  return sanitized;
}

/**
 * Validasi ketat untuk upload foto bukti pengaduan (Base64)
 */
export function validateBase64Image(dataUri: string): { valid: boolean; error?: string } {
  if (!dataUri || typeof dataUri !== 'string') {
    return { valid: true }; // Opsional (tidak wajib)
  }

  // Cek apakah diawali dengan format data URL gambar yang valid (JPEG, PNG, WEBP)
  const regex = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
  const match = dataUri.match(regex);

  if (!match) {
    return { valid: false, error: 'Format berkas foto tidak valid. Hanya JPG, PNG, atau WEBP yang diperbolehkan.' };
  }

  // Estimasi ukuran berkas dari base64: (panjang * 3) / 4 bytes
  const base64Data = match[2];
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxBytes = 2 * 1024 * 1024; // Maksimal 2MB

  if (sizeInBytes > maxBytes) {
    return { valid: false, error: 'Ukuran foto melebihi batas maksimal 2MB.' };
  }

  return { valid: true };
}

/**
 * Mendapatkan alamat IP klien dengan aman
 */
export function getClientIp(request: Request): string {
  const xForwardedFor = request.headers.get('x-forwarded-for');
  if (xForwardedFor) {
    const ips = xForwardedFor.split(',');
    return ips[0].trim();
  }
  const xRealIp = request.headers.get('x-real-ip');
  if (xRealIp) return xRealIp.trim();

  return '127.0.0.1';
}
