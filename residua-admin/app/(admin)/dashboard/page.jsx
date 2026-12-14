'use client';
import { useEffect, useRef, useState } from 'react';
import { Cabecalho, Kpi } from '@/components/ui';
import { Rosca, Barras } from '@/components/Graficos';
import { previsao, qualidade, rotas, relatos, fmt, dataBR } from '@/lib/dados';
import { base, gerarInsights, responder, SUGESTOES, PREMISSAS_PADRAO } from '@/lib/insights';

const CAT = ['#0E3B2E', '#12715B', '#4FA383', '#A9D4C3', '#E08A3C', '#B9C3BD'];

export default function Dashboard() {
  const b = base();
  const [prem, setPrem] = useState(PREMISSAS_PADRAO);
  const [insights, setInsights] = useState([]);
  const [visiveis, setVisiveis] = useState(0);
  const [gerando, setGerando] = useState(false);
  const fluxo = useRef(null);

  // Demanda por bairro: 5 maiores + outros
  const ordem = [...b.hoje.bairros].sort((a, c) => c.previsto - a.previsto);
  const top = ordem.slice(0, 5).map((x, k) => ({ nome: x.bairro, valor: x.previsto, cor: CAT[k] }));
  const outros = ordem.slice(5).reduce((s, x) => s + x.previsto, 0);
  const demanda = [...top, { nome: 'Outros bairros', valor: outros, cor: CAT[5] }];

  const cheias = relatos.filter((r) => r.status === 'cheia').length;
  const situacao = [
    { nome: 'Cheias', valor: cheias, cor: '#C2521F' },
    { nome: 'Vazias', valor: b.vazias, cor: '#4F86C6' },
    { nome: 'Pendentes', valor: b.paradas.length - relatos.length, cor: '#D9DFDA' },
  ];
  const conta = (n) => b.hoje.bairros.filter((x) => x.prioridade === n).length;
  const prioridades = [
    { nome: 'Alta', valor: conta('alta'), cor: '#C2521F' },
    { nome: 'Normal', valor: conta('normal'), cor: '#A9D4C3' },
    { nome: 'Baixa', valor: conta('baixa'), cor: '#4F86C6' },
  ].filter((x) => x.valor > 0);
  const vaziasBairro = b.lista.filter((x) => x.informadas >= 3).sort((a, c) => c.taxaVazia - a.taxaVazia)
    .map((x) => ({ nome: x.bairro, valor: x.taxaVazia, rotulo: `${fmt(x.taxaVazia * 100, 0)}%`, destaque: x.taxaVazia >= 0.5 }));
  const semanaMax = Math.max(...previsao.dias.map((d) => d.total));

  function gerar() {
    setGerando(true);
    setInsights(gerarInsights(prem));
    setVisiveis(0);
    setTimeout(() => fluxo.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  // Revela os blocos do fluxo um a um
  useEffect(() => {
    if (!gerando) return;
    if (visiveis >= insights.length) { setGerando(false); return; }
    const t = setTimeout(() => setVisiveis((v) => v + 1), 550);
    return () => clearTimeout(t);
  }, [gerando, visiveis, insights.length]);
  // Premissas mudaram depois de gerar: recalcula sem animação
  useEffect(() => { if (insights.length && !gerando) setInsights(gerarInsights(prem)); }, [prem]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <Cabecalho titulo="Dashboard" sub="Visão consolidada da operação e análise de cenários.">
        <button type="button" className="btn" onClick={gerar} disabled={gerando}>{gerando ? 'Gerando…' : 'Gerar insights'}</button>
      </Cabecalho>

      <section className="grade-4">
        <Kpi rotulo="Demanda da semana" valor={`${fmt(b.semana, 0)} t`} sub={`média de ${fmt(b.mediaDia, 0)} t por dia`} />
        <Kpi rotulo="Dia de pico" valor={`${fmt(b.pico.total, 0)} t`} sub={`${b.pico.dia_semana}, ${dataBR(b.pico.data)}`} />
        <Kpi rotulo="Paradas improdutivas" valor={`${fmt(b.taxaVazia * 100, 0)}%`} sub="lixeiras vazias na visita" />
        <Kpi rotulo="Erro da previsão" valor={`${fmt(qualidade.mape_modelo)}%`} sub="últimos 28 dias" />
      </section>

      <section className="grade-3">
        <div className="cartao">
          <div className="titulo-linha"><h2>Demanda por bairro</h2><span className="legenda">hoje</span></div>
          <Rosca dados={demanda} centro={`${fmt(b.hoje.total, 0)} t`} sub="previstas" unidade=" t" rotuloAria="Participação de cada bairro na demanda prevista de hoje" />
        </div>
        <div className="cartao">
          <div className="titulo-linha"><h2>Situação das lixeiras</h2><span className="legenda">hoje</span></div>
          <Rosca dados={situacao} centro={b.paradas.length} sub="lixeiras" rotuloAria="Lixeiras cheias, vazias e pendentes hoje" />
        </div>
        <div className="cartao">
          <div className="titulo-linha"><h2>Prioridade dos bairros</h2><span className="legenda">hoje</span></div>
          <Rosca dados={prioridades} centro={b.hoje.bairros.length} sub="bairros" rotuloAria="Quantidade de bairros por prioridade hoje" />
        </div>
      </section>

      <section className="grade-2">
        <div className="cartao">
          <div className="titulo-linha"><h2>Lixeiras vazias por bairro</h2><span className="legenda">em destaque: 50% ou mais</span></div>
          <Barras dados={vaziasBairro} />
        </div>
        <div className="cartao">
          <div className="titulo-linha"><h2>Demanda da semana</h2><span className="legenda">toneladas e caminhões</span></div>
          <ul className="barras">
            {previsao.dias.map((d) => (
              <li key={d.data}>
                <span className="barras-nome" style={{ textTransform: 'capitalize' }}>{d.dia_semana} {dataBR(d.data)}</span>
                <span className="barras-trilho"><span style={{ width: `${(d.total / semanaMax) * 100}%`, background: d === b.pico ? '#0E3B2E' : '#4FA383' }} /></span>
                <span className="mono barras-v">{fmt(d.total, 0)} t · {d.caminhoes}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grade-2 largo">
        <Assistente prem={prem} />
        <Premissas prem={prem} setPrem={setPrem} />
      </section>

      <section ref={fluxo} className="fluxo-sec" aria-live="polite">
        {insights.length === 0 ? (
          <div className="cartao fluxo-vazio">
            <h2>Fluxo de decisão</h2>
            <p className="legenda">Clique em <strong>Gerar insights</strong> para analisar demanda, frota, bairros, eventos, desempenho da previsão e o custo de sensores, com as opções de ação para cada ponto.</p>
            <button type="button" className="btn" onClick={gerar}>Gerar insights</button>
          </div>
        ) : (
          <>
            <div className="titulo-linha"><h2 className="h2-grande">Fluxo de decisão</h2><span className="legenda">{insights.length} pontos analisados · {relatos.length} registros de campo · {rotas.rotas.length} rotas</span></div>
            <ol className="fluxo">
              {insights.slice(0, visiveis).map((ins, k) => <Insight key={ins.id} ins={ins} n={k + 1} />)}
            </ol>
          </>
        )}
      </section>
    </>
  );
}

function Insight({ ins, n }) {
  return (
    <li className="no">
      <span className="no-num" aria-hidden="true">{n}</span>
      <div className="no-corpo cartao">
        <div className="no-topo"><span className="tag">{ins.categoria}</span><h3>{ins.titulo}</h3></div>
        <div className="etapa">
          <span className="etapa-rot">Situação</span>
          <ul className="evid">{ins.evidencia.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
        <div className="seta" aria-hidden="true" />
        <div className="etapa">
          <span className="etapa-rot">Opções</span>
          <div className="opcoes">
            {ins.opcoes.map((o) => (
              <div key={o.titulo} className={'opcao' + (o.destaque ? ' melhor' : '')}>
                {o.destaque && <span className="selo">Recomendada</span>}
                <strong>{o.titulo}</strong>
                <dl>{o.linhas.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              </div>
            ))}
          </div>
        </div>
        <div className="seta" aria-hidden="true" />
        <div className="etapa recomendacao">
          <span className="etapa-rot">Recomendação</span>
          <p>{ins.recomendacao}</p>
        </div>
      </div>
    </li>
  );
}

function Assistente({ prem }) {
  const [msgs, setMsgs] = useState([{ de: 'ia', texto: 'Olá! Analiso os dados de previsão, rotas e campo. Pergunte, por exemplo, se vale a pena instalar sensores.' }]);
  const [txt, setTxt] = useState('');
  const [pensando, setPensando] = useState(false);
  const caixa = useRef(null);
  // Rola só a caixa de mensagens (não a página) até a última mensagem
  useEffect(() => { const c = caixa.current; if (c) c.scrollTop = c.scrollHeight; }, [msgs, pensando]);

  function perguntar(q) {
    const pergunta = q.trim();
    if (!pergunta || pensando) return;
    setMsgs((m) => [...m, { de: 'eu', texto: pergunta }]);
    setTxt('');
    setPensando(true);
    setTimeout(() => {
      setMsgs((m) => [...m, { de: 'ia', ...responder(pergunta, prem) }]);
      setPensando(false);
    }, 700);
  }

  return (
    <div className="cartao chat">
      <div className="titulo-linha">
        <h2>Assistente de análise</h2>
        <span className="legenda">responde com base nos dados do sistema</span>
      </div>
      <div className="chat-msgs" ref={caixa}>
        {msgs.map((m, k) => (
          <div key={k} className={'msg ' + m.de}>
            {m.de === 'ia' && <span className="msg-av" aria-hidden="true">r</span>}
            <div className="msg-bolha">
              <p>{m.texto}</p>
              {m.itens && <ul>{m.itens.map((i) => <li key={i}>{i}</li>)}</ul>}
            </div>
          </div>
        ))}
        {pensando && <div className="msg ia"><span className="msg-av" aria-hidden="true">r</span><div className="msg-bolha digitando"><span /><span /><span /></div></div>}
      </div>
      <div className="chips">
        {SUGESTOES.slice(0, 4).map((s) => <button key={s} type="button" className="filtro" onClick={() => perguntar(s)}>{s}</button>)}
      </div>
      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); perguntar(txt); }}>
        <label htmlFor="pergunta" className="sr">Pergunta</label>
        <input id="pergunta" type="text" placeholder="Pergunte sobre os dados…" value={txt} onChange={(e) => setTxt(e.target.value)} />
        <button type="submit" className="btn" disabled={pensando || !txt.trim()}>Enviar</button>
      </form>
    </div>
  );
}

function Premissas({ prem, setPrem }) {
  const campos = [
    ['custoSensor', 'Custo do sensor (R$)', 50],
    ['instalacao', 'Instalação por sensor (R$)', 10],
    ['mensalidade', 'Mensalidade por sensor (R$)', 1],
    ['vidaUtil', 'Vida útil (anos)', 1],
    ['custoParada', 'Custo de uma parada (R$)', 1],
    ['eficaciaApp', 'Paradas vazias evitadas sem sensor (0 a 1)', 0.05],
  ];
  return (
    <div className="cartao form">
      <h2>Premissas de custo</h2>
      <p className="legenda">Usadas na análise de sensores. Substitua pelos valores cotados.</p>
      {campos.map(([k, rot, passo]) => (
        <div key={k} className="premissa">
          <label htmlFor={'p-' + k}>{rot}</label>
          <input id={'p-' + k} type="number" min="0" step={passo} value={prem[k]}
            onChange={(e) => setPrem({ ...prem, [k]: Number(e.target.value) })} />
        </div>
      ))}
      <button type="button" className="btn-sec" style={{ marginTop: 12 }} onClick={() => setPrem(PREMISSAS_PADRAO)}>Restaurar valores</button>
    </div>
  );
}
