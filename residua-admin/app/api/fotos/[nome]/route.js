// GET /api/fotos/<id>.jpg → foto enviada pelo tablet
import { promises as fs } from 'fs';
import path from 'path';
import { PASTA_FOTOS } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export async function GET(_req, { params }) {
  const { nome } = await params;
  if (!/^app-[0-9a-f]{10}\.jpg$/.test(nome)) return new Response('Não encontrado', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(PASTA_FOTOS, nome));
    return new Response(buf, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' } });
  } catch {
    return new Response('Não encontrado', { status: 404 });
  }
}
