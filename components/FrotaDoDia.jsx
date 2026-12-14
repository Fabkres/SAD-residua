'use client';
// Quadro "Frota do dia": quanto cada caminhão já coletou, andamento e status.
// O coletado é ESTIMADO: soma a carga prevista das lixeiras que o caminhão já informou pelo app.
import { useMemo } from 'react';
import { usePlano } from '@/components/Plano';
import { rotas as base, fmt, hora, dataBR } from '@/lib/dados';
import { redistribuir } from '@/lib/rotas';
import { useRelatos } from '@/lib/useRelatos';

const STATUS = {
  rota: { rotulo: 'Em rota', classe: 'baixa' },
  ok: { rotulo: 'Concluída', classe: 'ok' },
  zero: { rotulo: 'Não iniciada', classe: 'normal' },
  reserva: { rotulo: 'Reserva', classe: 'normal' },
};

export default function FrotaDoDia() {
  const { decisoes } = usePlano();
  const { todos } = useRelatos();
  const dec = decisoes.find((x) => x.dia_plano === base.dia);
  const n = dec ? dec.aprovado : base.caminhoes;
  const { rotas } = useMemo(() => redistribuir(n), [n]);
  const rel = Object.fromEntries(todos.map((r) => [r.lixeira, r]));

  const frota = rotas.map((r) => {
    const feitas = r.paradas.filter((p) => rel[p.lixeira]);
    const coletado = feitas.reduce((s, p) => s + p.carga_estimada, 0);
    const ultimo = feitas.map((p) => rel[p.lixeira].data_hora).sort().at(-1);
    const st = !r.paradas.length ? 'reserva' : feitas.length === r.paradas.length ? 'ok' : feitas.length ? 'rota' : 'zero';
    return {
      caminhao: r.caminhao, bairros: [...new Set(r.paradas.map((p) => p.bairro))],
      total: r.paradas.length, feitas: feitas.length, cheias: feitas.filter((p) => rel[p.lixeira].status === 'cheia').length,
      previsto: r.carga, coletado, ultimo, st,
    };
  }).sort((a, b) => b.coletado - a.coletado);

  const coletado = frota.reduce((s, f) => s + f.coletado, 0);
  const previsto = frota.reduce((s, f) => s + f.previsto, 0);
  const conta = (k) => frota.filter((f) => f.st === k).length;

  return (
    <section className="cartao">
      <div className="titulo-linha">
        <h2>Frota do dia</h2>
        <span className="legenda">{dataBR(base.dia)} · {n} caminhões · atualiza a cada 15 s</span>
      </div>

      <div className="frota-resumo">
        <div><span className="rotulo">Coletado (estimado)</span><strong className="mono">{fmt(coletado)} t</strong><span className="legenda">de {fmt(previsto)} t previstas</span></div>
        <div><span className="rotulo">Em rota</span><strong className="mono">{conta('rota')}</strong></div>
        <div><span className="rotulo">Concluídas</span><strong className="mono">{conta('ok')}</strong></div>
        <div><span className="rotulo">Não iniciadas</span><strong className="mono">{conta('zero')}</strong></div>
      </div>

      <ol className="frota">
        {frota.map((f, k) => (
          <li key={f.caminhao}>
            <span className="mono legenda">{String(k + 1).padStart(2, '0')}</span>
            <div className="frota-nome">
              <strong>{f.caminhao}</strong>
              <span className="legenda">{f.bairros.join(', ') || 'Sem paradas hoje'}</span>
            </div>
            <div className="frota-prog">
              <div className="frota-num"><span className="mono"><strong>{fmt(f.coletado)}</strong> / {fmt(f.previsto)} t</span><span className="legenda mono">{f.feitas}/{f.total} paradas · {f.cheias} cheias</span></div>
              <div className="barra"><div style={{ width: `${f.previsto ? Math.min(100, (f.coletado / f.previsto) * 100) : 0}%` }} /></div>
            </div>
            <span className="legenda mono frota-hora">{f.ultimo ? `último ${hora(f.ultimo)}` : '—'}</span>
            <span className={'pri ' + STATUS[f.st].classe} style={{ textTransform: 'none' }}>{STATUS[f.st].rotulo}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
