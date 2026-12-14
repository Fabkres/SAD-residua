'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePlano } from '@/components/Plano';
import { AbasDias, Cabecalho, Kpi, Pri } from '@/components/ui';
import { previsao, qualidade, relatos, dataBR, hora, fmt, totalInferior } from '@/lib/dados';
import { capa } from '@/lib/imagens';
import FrotaDoDia from '@/components/FrotaDoDia';

export default function Planejamento() {
  const { dia: i, decisoes, aprovar } = usePlano();
  const [cap, setCap] = useState(previsao.premissas.capacidade);
  const [viagens, setViagens] = useState(previsao.premissas.viagens);
  const d = previsao.dias[i];

  // Caminhões = limite superior da previsão ÷ (capacidade × viagens). O limite superior evita faltar caminhão.
  const recomendado = Math.max(1, Math.ceil(d.total_superior / (Math.max(cap, 1) * Math.max(viagens, 1))));
  const decisao = decisoes.find((x) => x.dia_plano === d.data);
  const [valor, setValor] = useState('');
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { setValor(''); setMotivo(''); setMsg(''); }, [i]);
  const aprovado = valor === '' ? (decisao ? decisao.aprovado : recomendado) : Number(valor);
  const mudou = aprovado !== recomendado;
  const atencao = d.bairros.filter((b) => b.prioridade !== 'normal');
  const cheias = relatos.filter((r) => r.status === 'cheia').length;
  const diaNome = d.dia_semana[0].toUpperCase() + d.dia_semana.slice(1);

  function enviar(e) {
    e.preventDefault();
    if (!(aprovado > 0 && aprovado <= 500)) return setMsg('Informe entre 1 e 500 caminhões.');
    if (mudou && !motivo.trim()) return setMsg('Informe o motivo do ajuste.');
    aprovar({ dia_plano: d.data, recomendado, aprovado, observacao: motivo.trim() });
    setValor(''); setMotivo(''); setMsg('Plano aprovado.');
  }

  return (
    <>
      <Cabecalho titulo="Planejamento da coleta">
        <Link className="btn-sec" href="/previsao">Previsão de demanda</Link>
        <Link className="btn" href="/rotas">Ver rotas</Link>
      </Cabecalho>

      <AbasDias />

      <section className="plano">
        <div className="plano-rec" style={{ backgroundImage: `linear-gradient(100deg, rgba(10,46,36,.97) 0%, rgba(10,46,36,.92) 45%, rgba(10,46,36,.55) 100%), url(${capa})` }}>
          <span className="sobre">Recomendação · {diaNome}, {dataBR(d.data)}</span>
          <div className="plano-num"><span>{recomendado}</span> caminhões</div>
          <p className="plano-sub">
            Demanda prevista de <strong>{fmt(d.total)} t</strong>, com faixa entre {fmt(totalInferior(d))} e {fmt(d.total_superior)} t.
          </p>
          <div className="plano-premissas">
            <label>Capacidade por viagem (t)
              <input type="number" min="1" step="0.5" value={cap} onChange={(e) => { setCap(Number(e.target.value)); setValor(''); }} />
            </label>
            <label>Viagens por turno
              <input type="number" min="1" step="1" value={viagens} onChange={(e) => { setViagens(Number(e.target.value)); setValor(''); }} />
            </label>
          </div>
        </div>

        <form className="cartao plano-aprova" onSubmit={enviar}>
          <h2>Aprovação do plano</h2>
          <label htmlFor="aprov">Caminhões aprovados</label>
          <input id="aprov" className="campo-grande" type="number" min="1" max="500" value={aprovado}
            onChange={(e) => { setValor(e.target.value); setMsg(''); }} />
          {mudou && <>
            <label htmlFor="motivo">Motivo do ajuste</label>
            <input id="motivo" type="text" maxLength={200} placeholder="Ex.: 2 caminhões em manutenção" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </>}
          <button className="btn" type="submit">Aprovar plano</button>
          <p className={'legenda' + (msg === 'Plano aprovado.' ? ' ok-txt' : msg ? ' err-txt' : '')} role="status">
            {msg || (decisao
              ? `Aprovado em ${dataBR(decisao.data_hora)} às ${hora(decisao.data_hora)} com ${decisao.aprovado} caminhões${decisao.observacao ? ` · ${decisao.observacao}` : ''}.`
              : 'Aguardando aprovação.')}
          </p>
        </form>
      </section>

      <section className="grade-4">
        <Kpi rotulo="Demanda prevista" valor={`${fmt(d.total)} t`} sub={`${d.bairros.length} bairros`} />
        <Kpi rotulo="Bairros em atenção" valor={atencao.length} sub="fora do padrão do dia" />
        <Kpi rotulo="Lixeiras cheias hoje" valor={`${cheias}/${relatos.length}`} sub="registros de campo" />
        <Kpi rotulo="Erro médio da previsão" valor={`${fmt(qualidade.mape_modelo)}%`} sub="últimos 28 dias" />
      </section>

      <section className="grade-2">
        <div className="cartao">
          <div className="titulo-linha"><h2>Bairros em atenção</h2><span className="legenda">{atencao.length} de {d.bairros.length}</span></div>
          {atencao.length ? (
            <ul className="atencao">
              {atencao.map((b) => (
                <li key={b.bairro}>
                  <div className="atencao-topo"><strong>{b.bairro}</strong><Pri nivel={b.prioridade} /></div>
                  <span className="legenda">{b.motivos.join(' · ')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="legenda">Nenhum bairro fora do padrão neste dia.</p>}
        </div>

        <div className="cartao">
          <div className="titulo-linha"><h2>Semana</h2></div>
          <div className="tabela-caixa">
            <table className="tabela">
              <thead><tr><th scope="col">Dia</th><th scope="col" className="num">Demanda</th><th scope="col" className="num">Caminhões</th><th scope="col">Situação</th></tr></thead>
              <tbody>
                {previsao.dias.map((x, k) => {
                  const dec = decisoes.find((y) => y.dia_plano === x.data);
                  return (
                    <tr key={x.data} className={k === i ? 'sel' : ''}>
                      <td style={{ textTransform: 'capitalize' }}>{x.dia_semana} {dataBR(x.data)}</td>
                      <td className="num">{fmt(x.total)} t</td>
                      <td className="num">{dec ? dec.aprovado : x.caminhoes}</td>
                      <td>{dec ? <span className="pri ok">aprovado</span> : <span className="pri normal">pendente</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <FrotaDoDia />

      <section className="cartao">
        <div className="titulo-linha"><h2>Prioridade dos bairros</h2><Link href="/previsao" className="link">Detalhar previsão</Link></div>
        <ol className="prioridades">
          {d.bairros.map((b, k) => (
            <li key={b.bairro}>
              <span className="mono legenda">{String(k + 1).padStart(2, '0')}</span>
              <span className="pr-nome">{b.bairro}</span>
              <span className="mono">{fmt(b.previsto)} t</span>
              <Pri nivel={b.prioridade} />
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
