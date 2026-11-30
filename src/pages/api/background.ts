import type { APIRoute } from 'astro';
import fs from 'node:fs';
import path from 'node:path';
import { getCustomBackgroundPath } from '@/lib/kuaConfig';

const MIME_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

export const GET: APIRoute = async () => {
  const customPath = getCustomBackgroundPath();
  const fallbackCandidates = [
    path.join(process.cwd(), 'public', 'bg-kua.jpg'),
    path.join(process.cwd(), 'dist', 'client', 'bg-kua.jpg')
  ];

  const filePath = customPath || fallbackCandidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    return new Response('Background image not found', { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || 'image/jpeg';
  const buffer = fs.readFileSync(filePath);

  return new Response(buffer, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
