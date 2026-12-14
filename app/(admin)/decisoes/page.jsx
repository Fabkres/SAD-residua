'use client';
import { usePlano } from '@/components/Plano';
import { Cabecalho, Kpi } from '@/components/ui';
import { dataBR, hora } from '@/lib/dados';

export default function Decisoes() {
  const { decisoes, limpar } = usePlano();
  const ajustadas = decisoes.filter((d) => d.aprovado !== d.recomendado);
  return (
    <>
      <Cabecalho titulo="Registro de decisões" sub="Recomendações do sistema e aprovações da gestão.">
        <button type="button" className="btn-sec" onClick={limpar}>Restaurar exemplo</button>
      </Cabecalho>

      <section className="grade-3">
        <Kpi rotulo="Planos aprovados" valor={decisoes.length} />
        <Kpi rotulo="Seguiram a recomendação" valor={decisoes.length - ajustadas.length} sub={`${decisoes.length ? Math.round(((decisoes.length - ajustadas.length) / decisoes.length) * 100) : 0}% dos planos`} />
        <Kpi rotulo="Ajustados pelo gestor" valor={ajustadas.length} sub="todos com motivo registrado" />
      </section>

      <section className="cartao">
        <div className="tabela-caixa">
          <table className="tabela">
            <thead><tr><th scope="col">Plano do dia</th><th scope="col">Aprovado em</th><th scope="col" className="num">Recomendado</th><th scope="col" className="num">Aprovado</th><th scope="col">Motivo do ajuste</th></tr></thead>
            <tbody>
              {decisoes.map((d, k) => (
                <tr key={k}>
                  <td className="mono">{dataBR(d.dia_plano)}</td>
                  <td className="mono">{dataBR(d.data_hora)} {hora(d.data_hora)}</td>
                  <td className="num">{d.recomendado}</td>
                  <td className={'num' + (d.aprovado !== d.recomendado ? ' pos' : '')}>{d.aprovado}</td>
                  <td>{d.observacao || <span className="legenda">seguiu a recomendação</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
