// GET  /api/relatos           → registros enviados pelo tablet
// POST /api/relatos (form)    → caminhao, lixeira, status (cheia|vazia), lat, lon, origem, foto (jpg)
import { NextResponse } from 'next/server';
import { rotas as base } from '@/lib/dados';
import { lerRelatos, salvarRelato } from '@/lib/servidor';

export const dynamic = 'force-dynamic';
const LIXEIRAS = new Map(base.rotas.flatMap((r) => r.paradas).map((p) => [p.lixeira, p.bairro]));

export async function GET() {
  return NextResponse.json(await lerRelatos(), { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req) {
  let form;
  try { form = await req.formData(); } catch { return NextResponse.json({ erro: 'Envie os dados como formulário.' }, { status: 400 }); }
  const caminhao = String(form.get('caminhao') || '').slice(0, 30);
  const lixeira = String(form.get('lixeira') || '');
  const status = String(form.get('status') || '');
  if (!caminhao) return NextResponse.json({ erro: 'Informe o caminhão.' }, { status: 400 });
  if (!LIXEIRAS.has(lixeira)) return NextResponse.json({ erro: 'Lixeira desconhecida.' }, { status: 400 });
  if (!['cheia', 'vazia'].includes(status)) return NextResponse.json({ erro: "Status deve ser 'cheia' ou 'vazia'." }, { status: 400 });

  let foto = null;
  const arq = form.get('foto');
  if (arq && typeof arq === 'object' && 'arrayBuffer' in arq) {
    const buf = Buffer.from(await arq.arrayBuffer());
    if (buf.length > 6_000_000) return NextResponse.json({ erro: 'Foto maior que 6 MB.' }, { status: 400 });
    if (!(buf[0] === 0xff && buf[1] === 0xd8)) return NextResponse.json({ erro: 'A foto precisa ser JPEG.' }, { status: 400 });
    foto = buf;
  }
  const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
  const coletorId = String(form.get('coletor_id') || '').slice(0, 40);
  const coletor = coletorId ? { id: coletorId } : null;   // só o ID: o nome do coletor não chega ao painel
  const r = await salvarRelato({
    coletor, caminhao, lixeira, bairro: LIXEIRAS.get(lixeira), status,
    lat: num(form.get('lat')), lon: num(form.get('lon')), precisao: num(form.get('precisao')),
    horaFoto: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(String(form.get('hora_foto') || '')) ? String(form.get('hora_foto')) : null,
    origem: String(form.get('origem') || 'lista').slice(0, 12), foto,
  });
  return NextResponse.json({ ok: true, ...r });
}
