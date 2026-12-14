'use client';
import { Cabecalho, Kpi } from '@/components/ui';
import GraficoLinha from '@/components/GraficoLinha';
import { qualidade as q, previsao, dataBR, fmt, pct } from '@/lib/dados';

export default function Desempenho() {
  const ef = q.efeitos;
  return (
    <>
      <Cabecalho titulo="Desempenho preditivo" />

      <section className="grade-4">
        <Kpi rotulo="Erro médio da previsão" valor={`${fmt(q.mape_modelo)}%`} sub={`${fmt(q.mae_modelo, 2)} t por bairro e dia`} />
        <Kpi rotulo="Referência: semana anterior" valor={`${fmt(q.mape_baseline)}%`} sub={`${fmt(q.mae_baseline, 2)} t por bairro e dia`} />
        <Kpi rotulo="Redução do erro" valor={`${fmt(q.reducao_erro_pct)}%`} sub="em relação à referência" />
        <Kpi rotulo="Registros de pesagem" valor={previsao.linhas_treino.toLocaleString('pt-BR')} sub="bairro × dia" />
      </section>

      <section className="cartao">
        <div className="titulo-linha"><h2>Demanda diária: realizado × previsto</h2><span className="legenda">toneladas por dia, últimos {q.dias_teste} dias</span></div>
        <GraficoLinha
          rotuloAria="Total diário realizado comparado com a previsão e com a referência da semana anterior"
          rotulos={q.serie.map((r) => dataBR(r.data))}
          altura={320}
          unidade="t/dia"
          legenda
          series={[
            { nome: 'Realizado', cor: '#0E3B2E', largura: 2.5, valores: q.serie.map((r) => r.real) },
            { nome: 'Previsão', cor: '#12715B', tracejado: true, valores: q.serie.map((r) => r.modelo) },
            { nome: 'Semana anterior', cor: '#A15C00', largura: 1.5, valores: q.serie.map((r) => r.baseline) },
          ]}
        />
      </section>

      <section className="grade-2">
        <div className="cartao">
          <h2>Efeito do dia da semana</h2>
          <div className="par">
            {ef.dia_semana_pct.flatMap(([d, v]) => [<span key={d} style={{ textTransform: 'capitalize' }}>{d}</span>, <span key={d + 'v'}>{pct(v)}</span>])}
          </div>
        </div>
        <div className="cartao">
          <h2>Outros fatores</h2>
          <div className="par">
            <span>Feriado</span><span>{pct(ef.feriado_pct)}</span>
            <span>Dia seguinte a feriado</span><span>{pct(ef.pos_feriado_pct)}</span>
            <span>Peso da média de 7 dias</span><span>{fmt(ef.peso_media_7d, 3)}</span>
          </div>
        </div>
      </section>
    </>
  );
}
