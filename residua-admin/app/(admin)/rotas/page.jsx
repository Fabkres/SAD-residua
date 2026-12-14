'use client';
import { useMemo, useState } from 'react';
import { usePlano } from '@/components/Plano';
import { Cabecalho, Kpi, Pri } from '@/components/ui';
import { previsao, rotas as base, dataBR, fmt, hora } from '@/lib/dados';
import { redistribuir, CAP_CAMINHAO } from '@/lib/rotas';
import { useRelatos } from '@/lib/useRelatos';


const CORES = ['#1D5FA8', '#C2521F', '#12715B', '#7A4FB5', '#A15C00', '#0E3B2E'];

export default function Rotas() {
  const { decisoes } = usePlano();
  const { todos: relatos } = useRelatos();
  const relatoDe = Object.fromEntries(relatos.map((r) => [r.lixeira, r]));
  const dec = decisoes.find((x) => x.dia_plano === base.dia);
  const n = dec ? dec.aprovado : base.caminhoes;
  const { rotas, sobra } = useMemo(() => redistribuir(n), [n]);
  const [modo, setModo] = useState('caminhao');
  const [sel, setSel] = useState(0);
  const dia = previsao.dias.find((x) => x.data === base.dia);
  const bairros = dia.bairros;
  const [bairroSel, setBairroSel] = useState(bairros[0].bairro);
  const r = rotas[Math.min(sel, rotas.length - 1)];
  const feita = (p) => !!relatoDe[p.lixeira];
  const todas = rotas.flatMap((x) => x.paradas.map((p) => ({ ...p, caminhao: x.caminhao })));
  const informadas = todas.filter(feita).length;

  // Resumo por bairro: paradas, caminhões que atendem, andamento e relatos
  const porBairro = bairros.map((b) => {
    const ps = todas.filter((p) => p.bairro === b.bairro);
    const rel = ps.map((p) => relatoDe[p.lixeira]).filter(Boolean);
    return { ...b, paradas: ps, caminhoes: [...new Set(ps.map((p) => p.caminhao))],
      feitas: rel.length, cheias: rel.filter((x) => x.status === 'cheia').length };
  });
  const b = porBairro.find((x) => x.bairro === bairroSel) || porBairro[0];
  const grupos = b.caminhoes.map((c, k) => ({ nome: c, cor: CORES[k % CORES.length], paradas: b.paradas.filter((p) => p.caminhao === c) }));

  return (
    <>
      <Cabecalho titulo="Rotas do dia" sub={`${dia.dia_semana[0].toUpperCase() + dia.dia_semana.slice(1)}, ${dataBR(base.dia)}`}>
        <div className="segmento" role="group" aria-label="Visualizar rotas">
          <button type="button" aria-pressed={modo === 'caminhao'} onClick={() => setModo('caminhao')}>Por caminhão</button>
          <button type="button" aria-pressed={modo === 'bairro'} onClick={() => setModo('bairro')}>Por bairro</button>
        </div>
      </Cabecalho>

      <section className="grade-4">
        <Kpi rotulo="Caminhões na rua" valor={rotas.filter((x) => x.paradas.length).length} sub={`${n} no plano`} />
        <Kpi rotulo="Paradas" valor={todas.length} sub={sobra.length ? `${sobra.length} sem caminhão: aumente a frota` : 'todas atribuídas'} />
        <Kpi rotulo="Paradas informadas" valor={`${Math.round((informadas / todas.length) * 100)}%`} sub={`${informadas} de ${todas.length}`} />
        <Kpi rotulo="Carga estimada" valor={`${fmt(rotas.reduce((s, x) => s + x.carga, 0))} t`} sub={`até ${fmt(CAP_CAMINHAO, 0)} t por caminhão`} />
      </section>

      {modo === 'caminhao' ? (
        <section className="grade-2 largo">
          <div className="cartao">
            <div className="titulo-linha"><h2>Caminhões</h2><span className="legenda">Clique para ver a rota</span></div>
            <div className="tabela-caixa">
              <table className="tabela">
                <thead><tr><th scope="col">Caminhão</th><th scope="col">Bairros</th><th scope="col" className="num">Paradas</th><th scope="col" className="num">Carga</th><th scope="col">Andamento</th></tr></thead>
                <tbody>
                  {rotas.map((x, k) => {
                    const f = x.paradas.filter(feita).length;
                    return (
                      <tr key={x.caminhao} className={x === r ? 'sel' : ''}>
                        <td style={{ whiteSpace: 'nowrap' }}><button type="button" className="lnk" onClick={() => setSel(k)}>{x.caminhao}</button></td>
                        <td className="bairros-cel">{[...new Set(x.paradas.map((p) => p.bairro))].join(', ') || 'Reserva'}</td>
                        <td className="num">{f}/{x.paradas.length}</td>
                        <td className="num">{fmt(x.carga)} t</td>
                        <td><div className="barra"><div style={{ width: `${x.paradas.length ? (f / x.paradas.length) * 100 : 0}%` }} /></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cartao">
            <div className="titulo-linha"><h2>{r.caminhao}</h2><span className="legenda mono">{r.paradas.length} paradas · {fmt(r.carga)} t</span></div>
            <Mapa todas={todas} grupos={[{ nome: r.caminhao, cor: '#1D5FA8', paradas: r.paradas }]} feita={feita} corPorPrioridade />
            <div className="legenda-g" style={{ marginBottom: 12 }}>
              <span><i style={{ background: '#C2521F' }} />prioridade alta</span>
              <span><i style={{ background: '#EDC27A' }} />normal</span>
              <span><i style={{ background: '#D9DFDA' }} />já informada</span>
            </div>
            <ListaParadas relatoDe={relatoDe} paradas={r.paradas} mostrar="bairro" vazio="Caminhão de reserva: sem paradas hoje." />
          </div>
        </section>
      ) : (
        <section className="grade-2 largo">
          <div className="cartao">
            <div className="titulo-linha">
              <h2>Bairros</h2>
              <label className="sel-inline">Bairro
                <select value={b.bairro} onChange={(e) => setBairroSel(e.target.value)}>
                  {porBairro.map((x) => <option key={x.bairro}>{x.bairro}</option>)}
                </select>
              </label>
            </div>
            <div className="tabela-caixa">
              <table className="tabela">
                <thead><tr><th scope="col">Bairro</th><th scope="col">Prioridade</th><th scope="col" className="num">Demanda</th><th scope="col" className="num">Lixeiras</th><th scope="col" className="num">Caminhões</th><th scope="col">Andamento</th></tr></thead>
                <tbody>
                  {porBairro.map((x) => (
                    <tr key={x.bairro} className={x.bairro === b.bairro ? 'sel' : ''}>
                      <td><button type="button" className="lnk" onClick={() => setBairroSel(x.bairro)}>{x.bairro}</button></td>
                      <td><Pri nivel={x.prioridade} /></td>
                      <td className="num">{fmt(x.previsto)} t</td>
                      <td className="num">{x.feitas}/{x.paradas.length}</td>
                      <td className="num">{x.caminhoes.length}</td>
                      <td><div className="barra"><div style={{ width: `${x.paradas.length ? (x.feitas / x.paradas.length) * 100 : 0}%` }} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cartao">
            <div className="titulo-linha"><h2>{b.bairro}</h2><Pri nivel={b.prioridade} /></div>
            <div className="mini-kpis">
              <div><span className="rotulo">Demanda</span><strong className="mono">{fmt(b.previsto)} t</strong></div>
              <div><span className="rotulo">Lixeiras</span><strong className="mono">{b.paradas.length}</strong></div>
              <div><span className="rotulo">Informadas</span><strong className="mono">{b.feitas}</strong></div>
              <div><span className="rotulo">Cheias</span><strong className="mono">{b.cheias}</strong></div>
            </div>
            <p className="legenda" style={{ margin: '14px 0' }}>{b.motivos.join(' · ')}</p>
            <Mapa todas={todas} grupos={grupos} feita={feita} />
            <div className="legenda-g" style={{ marginBottom: 12 }}>
              {grupos.map((g) => <span key={g.nome}><i style={{ background: g.cor }} />{g.nome}</span>)}
              <span><i style={{ background: '#D9DFDA' }} />já informada</span>
            </div>
            <ListaParadas relatoDe={relatoDe} paradas={b.paradas} mostrar="caminhao" vazio="Nenhuma lixeira atribuída a este bairro." />
          </div>
        </section>
      )}
    </>
  );
}

function ListaParadas({ relatoDe, paradas, mostrar, vazio }) {
  return (
    <ol className="lista" style={{ maxHeight: 320, overflowY: 'auto' }}>
      {paradas.map((p) => {
        const rel = relatoDe[p.lixeira];
        return (
          <li key={p.lixeira}>
            <span><span className="mono legenda">{String(p.ordem).padStart(2, '0')}</span>&nbsp; <span className="mono">{p.lixeira}</span> · {mostrar === 'bairro' ? p.bairro : p.caminhao}</span>
            <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              {rel ? <><span className="legenda mono">{hora(rel.data_hora)}</span><Pri nivel={rel.status} /></> : <span className="legenda">pendente</span>}
            </span>
          </li>
        );
      })}
      {!paradas.length && <li>{vazio}</li>}
    </ol>
  );
}

/** Mapa esquemático em SVG: posição das lixeiras (lat/lon) e as sequências escolhidas. */
function Mapa({ todas, grupos, feita, corPorPrioridade = false }) {
  const W = 640, H = 400, m = 24;
  const sel = grupos.flatMap((g) => g.paradas);
  const ref = sel.length ? sel : todas;
  const lats = ref.map((p) => p.lat), lons = ref.map((p) => p.lon);
  const folga = 0.002;
  const la0 = Math.min(...lats) - folga, la1 = Math.max(...lats) + folga, lo0 = Math.min(...lons) - folga, lo1 = Math.max(...lons) + folga;
  const k = Math.cos((((la0 + la1) / 2) * Math.PI) / 180);
  const esc = Math.min((W - 2 * m) / ((lo1 - lo0) * k), (H - 2 * m) / (la1 - la0));
  const ox = (W - (lo1 - lo0) * k * esc) / 2, oy = (H - (la1 - la0) * esc) / 2;
  const X = (p) => ox + (p.lon - lo0) * k * esc;
  const Y = (p) => oy + (la1 - p.lat) * esc;
  const cor = (p, g) => (feita(p) ? '#D9DFDA' : corPorPrioridade ? (p.prioridade === 'alta' ? '#C2521F' : p.prioridade === 'baixa' ? '#F6E7C8' : '#EDC27A') : g.cor);
  const claro = (c) => ['#D9DFDA', '#EDC27A', '#F6E7C8'].includes(c);

  return (
    <svg className="mapa" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa esquemático das lixeiras e das rotas selecionadas">
      {todas.filter((p) => X(p) > -10 && X(p) < W + 10 && Y(p) > -10 && Y(p) < H + 10)
        .map((p) => <circle key={p.lixeira} cx={X(p)} cy={Y(p)} r="3" fill="#B9C3BD" />)}
      {grupos.map((g) => (
        <g key={g.nome}>
          <polyline points={g.paradas.map((p) => `${X(p)},${Y(p)}`).join(' ')} fill="none" stroke={g.cor} strokeWidth="2.5" strokeLinejoin="round" opacity="0.8" />
          {g.paradas.map((p) => {
            const c = cor(p, g);
            return (
              <g key={p.lixeira}>
                <circle cx={X(p)} cy={Y(p)} r="10" fill={c} stroke="#15201B" strokeWidth="1.2" />
                <text x={X(p)} y={Y(p) + 3.5} textAnchor="middle" fill={claro(c) ? '#15201B' : '#fff'}>{p.ordem}</text>
              </g>
            );
          })}
        </g>
      ))}
      <text x={W - 10} y={H - 10} textAnchor="end" fill="#56645D">Norte ↑ · posições aproximadas</text>
    </svg>
  );
}
