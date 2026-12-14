// GET   /api/bonificacoes            → solicitações de todos os coletores (painel)
// POST  /api/bonificacoes {coletor_id, bonus_id} → coletor solicita (o painel só conhece o ID)
// PATCH /api/bonificacoes {id, status: aprovado|recusado}        → gestor decide
import { NextResponse } from 'next/server';
import { lerResgates, solicitarBonificacao, decidirBonificacao } from '@/lib/servidor';

export const dynamic = 'force-dynamic';
const erro = (m, s = 400) => NextResponse.json({ erro: m }, { status: s });

export async function GET() {
  return NextResponse.json((await lerResgates()).reverse(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req) {
  const d = await req.json().catch(() => ({}));
  if (!d.coletor_id) return erro('Informe o coletor.');
  try {
    return NextResponse.json({ ok: true, item: await solicitarBonificacao({ id: String(d.coletor_id).slice(0, 40) }, d.bonus_id) });
  } catch (e) { return erro(e.message); }
}

export async function PATCH(req) {
  const d = await req.json().catch(() => ({}));
  try { return NextResponse.json({ ok: true, item: await decidirBonificacao(d.id, d.status) }); } catch (e) { return erro(e.message); }
}
