// GET /api/rota?caminhao=Caminhão 01 → rota do caminhão para o tablet
import { NextResponse } from 'next/server';
import { previsao, rotas as base } from '@/lib/dados';
import { redistribuir } from '@/lib/rotas';
import { lerRelatos } from '@/lib/servidor';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const caminhao = new URL(req.url).searchParams.get('caminhao') || '';
  const n = base.caminhoes; // número recomendado para o dia
  const { rotas } = redistribuir(n);
  const feitas = new Map((await lerRelatos()).map((r) => [r.lixeira, r]));
  const rota = rotas.find((r) => r.caminhao === caminhao) || null;
  const dia = previsao.dias.find((d) => d.data === base.dia);
  return NextResponse.json({
    dia: base.dia, dia_semana: dia.dia_semana, caminhoes: n, frota: rotas.map((r) => r.caminhao),
    rota: rota && {
      ...rota,
      paradas: rota.paradas.map((p) => ({
        lixeira: p.lixeira, bairro: p.bairro, lat: p.lat, lon: p.lon, ordem: p.ordem,
        prioridade: p.prioridade, motivo: (p.motivos || [])[0] || '', carga: p.carga_estimada,
        feita: feitas.has(p.lixeira), status: feitas.get(p.lixeira)?.status || null,
      })),
    },
  }, { headers: { 'Cache-Control': 'no-store' } });
}
