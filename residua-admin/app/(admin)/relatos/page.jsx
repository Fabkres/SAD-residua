'use client';
import { useState } from 'react';
import { Cabecalho, Kpi, Pri } from '@/components/ui';
import { dataBR, hora } from '@/lib/dados';
import { useRelatos } from '@/lib/useRelatos';
import { fotoDe } from '@/lib/imagens';
import Foto from '@/components/Foto';
import Bonificacoes from '@/components/Bonificacoes';

const FILTROS = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'cheia', rotulo: 'Cheias' },
  { id: 'vazia', rotulo: 'Vazias' },
  { id: 'semfoto', rotulo: 'Sem foto' },
];

export default function Relatos() {
  const [filtro, setFiltro] = useState('todos');
  const { todos: relatos, doApp } = useRelatos();
  const relatosPorBairro = () => {
    const r = {};
    for (const x of relatos) { const b = (r[x.bairro] ||= { cheias: 0, vazias: 0 }); b[x.status === 'cheia' ? 'cheias' : 'vazias'] += 1; }
    return r;
  };
  const lista = [...relatos].sort((a, b) => b.data_hora.localeCompare(a.data_hora)).filter((r) =>
    filtro === 'todos' ? true : filtro === 'semfoto' ? !r.com_foto : r.status === filtro);
  const porBairro = Object.entries(relatosPorBairro()).sort((a, b) => b[1].cheias / (b[1].cheias + b[1].vazias) - a[1].cheias / (a[1].cheias + a[1].vazias));
  const pontos = {};
  for (const r of relatos) pontos[r.caminhao] = (pontos[r.caminhao] || 0) + r.pontos;
  const ranking = Object.entries(pontos).sort((a, b) => b[1] - a[1]);
  const cheias = relatos.filter((r) => r.status === 'cheia').length;
  const comFoto = relatos.filter((r) => r.com_foto).length;

  return (
    <>
      <Cabecalho titulo="Monitoramento de campo" sub={`Registros enviados pelas equipes de coleta em ${dataBR(relatos[0].data_hora)}.`}>
        {doApp.length > 0 && <span className="pri ok" style={{ textTransform: 'none' }}>{doApp.length} recebidos do tablet</span>}
      </Cabecalho>

      <section className="grade-4">
        <Kpi rotulo="Registros" valor={relatos.length} sub={`até ${hora(lista[0].data_hora)}`} />
        <Kpi rotulo="Lixeiras cheias" valor={cheias} sub={`${Math.round((cheias / relatos.length) * 100)}% dos registros`} />
        <Kpi rotulo="Com foto" valor={comFoto} sub={`${Math.round((comFoto / relatos.length) * 100)}% dos registros`} />
        <Kpi rotulo="Localizados por GPS" valor={relatos.filter((r) => r.origem_local === 'gps').length} sub="posição confirmada" />
      </section>

      <section className="grade-2 largo">
        <div className="cartao">
          <div className="titulo-linha">
            <h2>Últimos registros</h2>
            <div className="filtros" role="group" aria-label="Filtrar relatos">
              {FILTROS.map((f) => (
                <button key={f.id} type="button" className="filtro" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>{f.rotulo}</button>
              ))}
            </div>
          </div>
          <div className="fotos">
            {lista.slice(0, 9).map((r) => (
              <figure className="foto" key={r.id}>
                {r.com_foto
                  ? <Foto src={r.foto || fotoDe(r.status, r.id).src} alt={`Lixeira ${r.lixeira} registrada como ${r.status}`} />
                  : <div className="foto-img sem">sem foto</div>}
                <figcaption>
                  <Pri nivel={r.status} />
                  <span><span className="mono">{r.lixeira}</span> · {r.bairro}</span>
                  <span className="legenda">{r.do_app ? `Tablet · foto ${r.hora_foto ? r.hora_foto.slice(11, 19) : hora(r.data_hora)} · ` : `${hora(r.data_hora)} · `}{r.caminhao}{r.origem_local === 'gps' ? ' · GPS' : ''} · {r.pontos ? `+${r.pontos}` : '0'} pts</span>
                </figcaption>
              </figure>
            ))}
          </div>
          {lista.length > 9 && <p className="legenda nota">Mostrando os 9 mais recentes de {lista.length}.</p>}
        </div>

        <div className="coluna">
          <Bonificacoes />
          <div className="cartao">
            <div className="titulo-linha"><h2>Por bairro</h2><span className="legenda">cheias / registros</span></div>
            <ul className="lista">
              {porBairro.map(([b, v]) => {
                const tot = v.cheias + v.vazias;
                const alta = tot >= 3 && v.cheias / tot >= 0.6;
                return (
                  <li key={b}>
                    <span>{b}</span>
                    <span style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span className="mono">{v.cheias}/{tot}</span>
                      {alta ? <Pri nivel="alta" /> : <Pri nivel="normal" />}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="cartao">
            <div className="titulo-linha"><h2>Pontos por caminhão</h2><span className="legenda">+10 por registro com foto</span></div>
            <ol className="ranking">
              {ranking.map(([c, p], k) => (
                <li key={c}><span><span className="mono legenda">{k + 1}º</span>&nbsp; {c}</span><span className="mono">{p}</span></li>
              ))}
            </ol>
            <p className="legenda nota">Somente registros com foto pontuam. As fotos ficam disponíveis para auditoria.</p>
          </div>
        </div>
      </section>
    </>
  );
}
