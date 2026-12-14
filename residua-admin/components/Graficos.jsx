'use client';
import { fmt } from '@/lib/dados';

/** Gráfico de rosca (pizza com centro vazado) em SVG, com legenda e percentuais. */
export function Rosca({ dados, centro, sub, unidade = '', rotuloAria }) {
  const total = dados.reduce((s, d) => s + d.valor, 0) || 1;
  const R = 70, r = 46, C = 90;
  let ang = -Math.PI / 2;
  const fatias = dados.map((d) => {
    const a0 = ang, a1 = ang + (d.valor / total) * Math.PI * 2;
    ang = a1;
    const grande = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad, raio) => [C + raio * Math.cos(rad), C + raio * Math.sin(rad)];
    const [x0, y0] = p(a0, R), [x1, y1] = p(a1, R), [x2, y2] = p(a1, r), [x3, y3] = p(a0, r);
    const cheio = d.valor / total > 0.9999;
    const caminho = cheio
      ? `M${C - R},${C} a${R},${R} 0 1,0 ${2 * R},0 a${R},${R} 0 1,0 ${-2 * R},0 M${C - r},${C} a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 ${-2 * r},0`
      : `M${x0},${y0} A${R},${R} 0 ${grande} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${grande} 0 ${x3},${y3} Z`;
    return { ...d, caminho };
  });
  return (
    <div className="rosca">
      <svg viewBox="0 0 180 180" role="img" aria-label={rotuloAria}>
        {fatias.map((f) => <path key={f.nome} d={f.caminho} fill={f.cor} stroke="#fff" strokeWidth="2" fillRule="evenodd"><title>{`${f.nome}: ${fmt(f.valor, unidade ? 1 : 0)}${unidade}`}</title></path>)}
        <text x="90" y="88" textAnchor="middle" className="rosca-n">{centro}</text>
        <text x="90" y="106" textAnchor="middle" className="rosca-s">{sub}</text>
      </svg>
      <ul className="rosca-leg">
        {dados.map((d) => (
          <li key={d.nome}>
            <i style={{ background: d.cor }} />
            <span>{d.nome}</span>
            <span className="mono">{fmt((d.valor / total) * 100, 0)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras horizontais simples (valores de 0 a 1 mostrados como %). */
export function Barras({ dados, cor = '#12715B' }) {
  const max = Math.max(...dados.map((d) => d.valor), 0.0001);
  return (
    <ul className="barras">
      {dados.map((d) => (
        <li key={d.nome}>
          <span className="barras-nome">{d.nome}</span>
          <span className="barras-trilho"><span style={{ width: `${(d.valor / max) * 100}%`, background: d.destaque ? '#C2521F' : cor }} /></span>
          <span className="mono barras-v">{d.rotulo}</span>
        </li>
      ))}
    </ul>
  );
}
