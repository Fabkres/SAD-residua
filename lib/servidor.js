// Armazenamento simples no disco para os registros que chegam do tablet.
// Só roda no servidor (rotas /api). Os arquivos ficam em residua-admin/dados-app/.
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { BONIFICACOES, NIVEIS } from '@/lib/bonus';

const PASTA = path.join(process.cwd(), 'dados-app');
const ARQ = path.join(PASTA, 'relatos.json');
export const PASTA_FOTOS = path.join(PASTA, 'fotos');
const PONTOS_POR_FOTO = 10;
const JANELA_MIN = 30;

export async function lerRelatos() {
  try { return JSON.parse(await fs.readFile(ARQ, 'utf8')); } catch { return []; }
}

async function gravar(lista) {
  await fs.mkdir(PASTA, { recursive: true });
  const tmp = ARQ + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(lista, null, 1));
  await fs.rename(tmp, ARQ);
}

/** Hora local no formato AAAA-MM-DDTHH:MM */
function agoraLocal() {
  const t = new Date();
  return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export async function salvarRelato({ coletor, caminhao, lixeira, bairro, status, lat, lon, precisao, horaFoto, origem, foto }) {
  const lista = await lerRelatos();
  const id = 'app-' + crypto.randomBytes(5).toString('hex');
  let nomeFoto = '';
  if (foto) {
    await fs.mkdir(PASTA_FOTOS, { recursive: true });
    nomeFoto = id + '.jpg';
    await fs.writeFile(path.join(PASTA_FOTOS, nomeFoto), foto);
  }
  const agora = Date.now();
  const repetido = lista.some((r) => r.lixeira === lixeira && agora - r.ts < JANELA_MIN * 60000);
  let pontos = 0, mensagem;
  if (!nomeFoto) mensagem = 'Enviado sem foto: não conta pontos.';
  else if (repetido) mensagem = 'Lixeira já informada há menos de 30 min: não conta pontos.';
  else { pontos = PONTOS_POR_FOTO; mensagem = `+${PONTOS_POR_FOTO} pontos`; }

  const relato = {
    id, ts: agora, data_hora: agoraLocal(), coletor_id: coletor?.id || null, caminhao, lixeira, bairro, status,
    lat: lat ?? null, lon: lon ?? null, precisao_m: precisao ?? null, hora_foto: horaFoto || null, origem_local: origem || 'lista',
    com_foto: !!nomeFoto, foto: nomeFoto ? `/api/fotos/${nomeFoto}` : null, pontos, do_app: true,
  };
  lista.push(relato);
  await gravar(lista);
  const p = await perfil(coletor?.id, lista);
  return { relato, mensagem, pontos: p ? p.saldo : 0 };
}

// ---------------------------------------------------------------- perfil do coletor e bonificações

const ARQ_RESGATES = path.join(PASTA, 'resgates.json');

// Solicitações de exemplo, para a tela não começar vazia. Valem até o primeiro arquivo ser gravado
// (aprovar, recusar ou uma solicitação nova) e voltam se a pasta dados-app for apagada.
// Ficam fora do saldo dos coletores (exemplo: true).
function exemplosResgates() {
  const d = (dias, h) => { const t = new Date(Date.now() - dias * 864e5); t.setHours(h, 0, 0, 0);
    return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const b = (id) => BONIFICACOES.find((x) => x.id === id);
  const item = (n, col, bid, dias, h, status) => ({ id: 'bon-ex' + n, data_hora: d(dias, h), coletor_id: col,
    bonus_id: bid, bonus: b(bid).titulo, custo: b(bid).custo, status, exemplo: true });
  return [
    item(1, 'COL-1044', 'folga', 9, 15, 'aprovado'),
    item(2, 'COL-1043', 'destaque', 6, 11, 'aprovado'),
    item(3, 'COL-1045', 'saida', 4, 16, 'recusado'),
    item(4, 'COL-1046', 'destaque', 2, 10, 'pendente'),
    item(5, 'COL-1043', 'escala', 1, 14, 'pendente'),
    item(6, 'COL-1044', 'saida', 0, 9, 'pendente'),
  ];
}

export async function lerResgates() {
  try { return JSON.parse(await fs.readFile(ARQ_RESGATES, 'utf8')); } catch { return exemplosResgates(); }
}

async function gravarResgates(lista) {
  await fs.mkdir(PASTA, { recursive: true });
  await fs.writeFile(ARQ_RESGATES + '.tmp', JSON.stringify(lista, null, 1));
  await fs.rename(ARQ_RESGATES + '.tmp', ARQ_RESGATES);
}

/** Pontos ganhos, gastos (bonificações não recusadas), nível e histórico do coletor. */
export async function perfil(coletorId, relatos) {
  if (!coletorId) return null;
  const meus = (relatos || (await lerRelatos())).filter((r) => r.coletor_id === coletorId);
  const resgates = (await lerResgates()).filter((r) => r.coletor_id === coletorId && !r.exemplo);
  const hoje = agoraLocal().slice(0, 10);
  const ganhos = meus.reduce((s, r) => s + r.pontos, 0);
  const gastos = resgates.filter((r) => r.status !== 'recusado').reduce((s, r) => s + r.custo, 0);
  const nivel = [...NIVEIS].reverse().find((n) => ganhos >= n.minimo) || NIVEIS[0];
  const proximo = NIVEIS.find((n) => n.minimo > ganhos) || null;
  const deHoje = meus.filter((r) => r.data_hora.startsWith(hoje));
  return {
    ganhos, gastos, saldo: ganhos - gastos, nivel, proximo,
    hoje: { registros: deHoje.length, pontos: deHoje.reduce((s, r) => s + r.pontos, 0) },
    registros: meus.length, comFoto: meus.filter((r) => r.com_foto).length,
    historico: [...meus].reverse().slice(0, 12).map((r) => ({ id: r.id, data_hora: r.data_hora, lixeira: r.lixeira, bairro: r.bairro, status: r.status, pontos: r.pontos, com_foto: r.com_foto })),
    resgates: [...resgates].reverse(),
  };
}

export async function solicitarBonificacao(coletor, bonusId) {
  const bonus = BONIFICACOES.find((b) => b.id === bonusId);
  if (!bonus) throw new Error('Bonificação desconhecida.');
  const p = await perfil(coletor.id);
  if (!p || p.saldo < bonus.custo) throw new Error('Pontos insuficientes.');
  const lista = await lerResgates();
  const item = { id: 'bon-' + crypto.randomBytes(4).toString('hex'), data_hora: agoraLocal(), coletor_id: coletor.id,
    bonus_id: bonus.id, bonus: bonus.titulo, custo: bonus.custo, status: 'pendente' };
  lista.push(item);
  await gravarResgates(lista);
  return item;
}

export async function decidirBonificacao(id, status) {
  if (!['aprovado', 'recusado'].includes(status)) throw new Error('Status inválido.');
  const lista = await lerResgates();
  const item = lista.find((r) => r.id === id);
  if (!item) throw new Error('Solicitação não encontrada.');
  item.status = status; item.decidido_em = agoraLocal();
  await gravarResgates(lista);
  return item;
}
