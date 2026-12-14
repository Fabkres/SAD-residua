'use client';
import { usePlano } from '@/components/Plano';
import { previsao, dataBR, fmt } from '@/lib/dados';

export function Pri({ nivel }) {
  return <span className={'pri ' + nivel}>{nivel}</span>;
}

// Cabeçalho das páginas: só o título (sem subtítulo) e as ações à direita.
export function Cabecalho({ titulo, children }) {
  return (
    <header className="cabecalho">
      <div>
        <h1>{titulo}</h1>
      </div>
      {children && <div className="cab-acoes">{children}</div>}
    </header>
  );
}

/** Abas dos 7 dias da previsão. O dia escolhido vale para todas as telas. */
export function AbasDias({ mostrarCaminhoes = true }) {
  const { dia, setDia } = usePlano();
  return (
    <div className="abas" role="tablist" aria-label="Dia do plano">
      {previsao.dias.map((d, i) => (
        <button key={d.data} type="button" role="tab" aria-selected={i === dia} className="aba" onClick={() => setDia(i)}>
          <span className="aba-dia">{d.dia_semana} {dataBR(d.data)}</span>
          <span className="aba-t">{fmt(d.total, 0)} t{mostrarCaminhoes ? ` · ${d.caminhoes} cam.` : ''}</span>
          {d.feriado && <span className="aba-fer">{d.feriado}</span>}
        </button>
      ))}
    </div>
  );
}

export function Kpi({ rotulo, valor, sub, destaque }) {
  return (
    <div className={'cartao kpi' + (destaque ? ' destaque' : '')}>
      <span className="rotulo">{rotulo}</span>
      <span className="kpi-n">{valor}</span>
      {sub && <span className="legenda">{sub}</span>}
    </div>
  );
}
