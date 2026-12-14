'use client';
import { useState } from 'react';
import { usePlano } from '@/components/Plano';
import { AbasDias, Cabecalho, Pri } from '@/components/ui';
import GraficoLinha from '@/components/GraficoLinha';
import { previsao, historico, dataBR, fmt, pct } from '@/lib/dados';

export default function Previsao() {
  const { dia: i } = usePlano();
  const d = previsao.dias[i];
  const [sel, setSel] = useState(d.bairros[0].bairro);
  const b = d.bairros.find((x) => x.bairro === sel) || d.bairros[0];
  const e = b.explicacao;

  // Histórico (linha cheia) emendado com a previsão dos 7 dias (tracejada)
  const hist = historico[b.bairro];
  const prev = previsao.dias.map((x) => x.bairros.find((y) => y.bairro === b.bairro));
  const n = hist.length;
  const vazio = Array(n - 1).fill(null);
  const ultimo = hist[n - 1].toneladas;
  const rotulos = [...hist.map((h) => dataBR(h.data)), ...previsao.dias.map((x) => dataBR(x.data))];

  return (
    <>
      <Cabecalho titulo="Previsão de demanda" sub="Toneladas previstas por bairro nos próximos 7 dias." />
      <AbasDias mostrarCaminhoes={false} />

      <section className="grade-2">
        <div className="cartao">
          <div className="titulo-linha"><h2>{d.dia_semana[0].toUpperCase() + d.dia_semana.slice(1)}, {dataBR(d.data)}</h2><span className="legenda">{fmt(d.total)} t no total</span></div>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead><tr><th scope="col">Bairro</th><th scope="col">Prioridade</th><th scope="col" className="num">Previsto</th><th scope="col" className="num">Faixa 80%</th><th scope="col" className="num">vs. 7 dias</th></tr></thead>
              <tbody>
                {d.bairros.map((x) => (
                  <tr key={x.bairro} className={x.bairro === b.bairro ? 'sel' : ''}>
                    <td>
                      <button type="button" className="lnk" onClick={() => setSel(x.bairro)}>{x.bairro}</button>
                      {x.evento > 0 && <span className="tag-ev">evento</span>}
                    </td>
                    <td><Pri nivel={x.prioridade} /></td>
                    <td className="num">{fmt(x.previsto)} t</td>
                    <td className="num">{fmt(x.inferior)}–{fmt(x.superior)}</td>
                    <td className={'num ' + (x.variacao_pct > 8 ? 'pos' : x.variacao_pct < -8 ? 'neg' : '')}>{pct(x.variacao_pct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="cartao" aria-live="polite">
          <div className="titulo-linha"><h2>Por que {fmt(b.previsto)} t em {b.bairro}?</h2><Pri nivel={b.prioridade} /></div>
          <div className="explica">
            <div className="linha"><span>Nível recente do bairro (média dos últimos 7 dias: {fmt(e.media_7d)} t)</span><span>{fmt(e.nivel_recente)} t</span></div>
            {e.fatores.map((f) => (
              <div className="linha" key={f.nome}><span>{f.nome}</span><span className={f.pct >= 0 ? 'pos' : 'neg'}>{pct(f.pct)}</span></div>
            ))}
            <div className="linha total"><span>Previsão para {d.dia_semana}, {dataBR(d.data)}</span><span>{fmt(b.previsto)} t</span></div>
          </div>
          <GraficoLinha
            rotuloAria={`Toneladas pesadas e previstas em ${b.bairro}`}
            rotulos={rotulos}
            faixa={{ sup: [...vazio, ultimo, ...prev.map((p) => p.superior)], inf: [...vazio, ultimo, ...prev.map((p) => p.inferior)] }}
            series={[
              { nome: 'Pesado', cor: '#0E3B2E', valores: [...hist.map((h) => h.toneladas), ...prev.map(() => null)] },
              { nome: 'Previsto', cor: '#12715B', tracejado: true, valores: [...vazio, ultimo, ...prev.map((p) => p.previsto)], destaque: n + i },
            ]}
            legenda
          />
          <p className="legenda nota">Motivos de prioridade: {b.motivos.join(' · ')}.</p>
        </div>
      </section>
    </>
  );
}
