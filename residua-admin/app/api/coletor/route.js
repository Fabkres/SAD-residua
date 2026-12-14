// GET /api/coletor?id=COL-1043 → dados para o gestor analisar uma solicitação de bonificação.
import { NextResponse } from 'next/server';
import { lerRelatos, lerResgates } from '@/lib/servidor';
import { COLETORES } from '@/lib/coletores';
import { fotoDe } from '@/lib/imagens';

export const dynamic = 'force-dynamic';
const PONTOS_POR_FOTO = 10;

export async function GET(req) {
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ erro: 'Informe o ID.' }, { status: 400 });
  const cad = COLETORES[id] || null;
  const meus = (await lerRelatos()).filter((r) => r.coletor_id === id);
  const resgates = (await lerResgates()).filter((r) => r.coletor_id === id);
  const ant = cad?.anterior || { registros: 0, comFoto: 0 };

  const registros = ant.registros + meus.length;
  const comFoto = ant.comFoto + meus.filter((r) => r.com_foto).length;
  const ganhos = ant.comFoto * PONTOS_POR_FOTO + meus.reduce((s, r) => s + r.pontos, 0);

  const reais = [...meus].reverse().filter((r) => r.com_foto).slice(0, 4)
    .map((r) => ({ src: r.foto, status: r.status, bairro: r.bairro, data_hora: r.data_hora, exemplo: false }));
  const exemplos = Array.from({ length: Math.max(0, Math.min(4, ant.comFoto) - reais.length) }, (_, i) => {
    const status = i % 3 === 2 ? 'vazia' : 'cheia';
    return { src: fotoDe(status, id + i, 320).src, status, bairro: cad?.bairro || '—', data_hora: null, exemplo: true };
  });
  const ultimoCaminhao = [...meus].reverse().find((r) => r.caminhao)?.caminhao;

  return NextResponse.json({
    id, cadastrado: !!cad, nome: cad?.nome || null, desde: cad?.desde || null,
    caminhao: ultimoCaminhao || cad?.caminhao || null,
    registros, comFoto, ganhos, resgates: resgates.reverse(), fotos: [...reais, ...exemplos],
  }, { headers: { 'Cache-Control': 'no-store' } });
}
