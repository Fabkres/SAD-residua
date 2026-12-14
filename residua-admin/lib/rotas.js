// Divisão das paradas entre caminhões (usada pela tela de rotas e pela API do tablet).
import { previsao, rotas as base } from '@/lib/dados';

export const CAP_CAMINHAO = previsao.premissas.capacidade * previsao.premissas.viagens;
export const nomeCaminhao = (k) => `Caminhão ${String(k).padStart(2, '0')}`;

/**
 * Redivide as paradas entre N caminhões mantendo a ordem do plano
 * (bairros por prioridade e, dentro do bairro, a lixeira mais próxima).
 * Cada caminhão recebe ~carga total ÷ N, sem passar da capacidade.
 */
export function redistribuir(n) {
  const paradas = base.rotas.flatMap((r) => r.paradas);
  const total = paradas.reduce((s, p) => s + p.carga_estimada, 0);
  const alvo = Math.min(CAP_CAMINHAO, total / n);
  const rotas = Array.from({ length: n }, (_, k) => ({ caminhao: nomeCaminhao(k + 1), paradas: [], carga: 0 }));
  const sobra = [];
  let k = 0;
  for (const p of paradas) {
    while (k < n && rotas[k].paradas.length &&
      (k === n - 1 ? rotas[k].carga + p.carga_estimada > CAP_CAMINHAO : rotas[k].carga + p.carga_estimada / 2 > alvo)) k++;
    if (k >= n) { sobra.push(p); continue; }
    rotas[k].paradas.push({ ...p, ordem: rotas[k].paradas.length + 1 });
    rotas[k].carga += p.carga_estimada;
  }
  return { rotas, sobra };
}
