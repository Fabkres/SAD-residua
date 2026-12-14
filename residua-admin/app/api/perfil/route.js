// GET /api/perfil?coletor=<matrícula> → pontos, nível, histórico e bonificações do coletor
import { NextResponse } from 'next/server';
import { perfil } from '@/lib/servidor';
import { BONIFICACOES, NIVEIS } from '@/lib/bonus';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const id = new URL(req.url).searchParams.get('coletor') || '';
  if (!id) return NextResponse.json({ erro: 'Informe o coletor.' }, { status: 400 });
  return NextResponse.json({ perfil: await perfil(id), bonificacoes: BONIFICACOES, niveis: NIVEIS }, { headers: { 'Cache-Control': 'no-store' } });
}
