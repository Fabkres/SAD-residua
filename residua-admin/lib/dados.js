// Dados de exemplo exportados do modelo de previsão (Python).
// Para trocar por uma API de verdade, substitua estes imports por chamadas fetch().
import previsao from '@/data/previsao.json';
import historico from '@/data/historico.json';
import qualidade from '@/data/qualidade.json';
import rotas from '@/data/rotas.json';
import relatos from '@/data/relatos.json';
import eventos from '@/data/eventos.json';
import decisoes from '@/data/decisoes.json';

export { previsao, historico, qualidade, rotas, relatos, eventos, decisoes };

export const fmt = (n, casas = 1) =>
  Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const pct = (n) => (n > 0 ? '+' : '') + fmt(n, 1) + '%';
export const dataBR = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
export const hora = (iso) => iso.slice(11, 16);

/** Relatos de hoje agrupados por bairro: { bairro: { cheias, vazias } } */
export function relatosPorBairro() {
  const r = {};
  for (const x of relatos) {
    const b = (r[x.bairro] ||= { cheias: 0, vazias: 0 });
    b[x.status === 'cheia' ? 'cheias' : 'vazias'] += 1;
  }
  return r;
}

/** Faixa inferior somada dos bairros de um dia. */
export const totalInferior = (dia) => dia.bairros.reduce((s, b) => s + b.inferior, 0);
