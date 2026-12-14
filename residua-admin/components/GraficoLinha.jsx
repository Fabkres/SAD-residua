'use client';
// Gráfico de linhas em SVG puro (sem biblioteca), com faixa opcional e dica ao passar o mouse.
import { useEffect, useRef, useState } from 'react';
import { fmt } from '@/lib/dados';

/**
 * rotulos: ['01/12', ...]
 * series:  [{ nome, cor, valores: [n|null], tracejado?, destaque?: indice }]
 * faixa:   { sup: [n|null], inf: [n|null], cor } (opcional)
 */
export default function GraficoLinha({ rotulos, series, faixa, altura = 260, unidade = 't', legenda = false, rotuloAria }) {
  const [foco, setFoco] = useState(null);
  // A largura do desenho acompanha a largura real do cartão, para o texto não encolher.
  const caixa = useRef(null);
  const [L, setL] = useState(800);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setL(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(caixa.current);
    return () => ro.disconnect();
  }, []);
  const M = { e: 44, d: 28, t: 12, b: 26 };
  const H = altura;
  const todos = [...series.flatMap((s) => s.valores), ...(faixa ? [...faixa.sup, ...faixa.inf] : [])].filter((v) => v != null);
  const minV = Math.min(...todos), maxV = Math.max(...todos);
  const pad = (maxV - minV) * 0.08 || 1;
  const y0 = Math.max(0, minV - pad), y1 = maxV + pad;
  const n = rotulos.length;
  const x = (i) => M.e + (i * (L - M.e - M.d)) / Math.max(n - 1, 1);
  const y = (v) => M.t + (1 - (v - y0) / (y1 - y0)) * (H - M.t - M.b);

  const caminho = (vals) => {
    let d = '', aberto = false;
    vals.forEach((v, i) => {
      if (v == null) { aberto = false; return; }
      d += `${aberto ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      aberto = true;
    });
    return d;
  };
  const area = faixa && (() => {
    const idx = faixa.sup.map((v, i) => (v != null && faixa.inf[i] != null ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) return null;
    const cima = idx.map((i) => `${x(i)},${y(faixa.sup[i])}`).join(' L');
    const baixo = [...idx].reverse().map((i) => `${x(i)},${y(faixa.inf[i])}`).join(' L');
    return `M${cima} L${baixo} Z`;
  })();

  const ticks = Array.from({ length: 5 }, (_, i) => y0 + ((y1 - y0) * i) / 4);
  const passo = Math.ceil(n / Math.max(3, Math.floor(L / 90)));

  function mover(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * L;
    const i = Math.round(((px - M.e) / (L - M.e - M.d)) * (n - 1));
    setFoco(i >= 0 && i < n ? i : null);
  }

  return (
    <div className="grafico" ref={caixa}>
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={rotuloAria} onMouseMove={mover} onMouseLeave={() => setFoco(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.e} x2={L - M.d} y1={y(t)} y2={y(t)} stroke="#EEF1EE" />
            <text x={M.e - 8} y={y(t) + 4} textAnchor="end" className="eixo">{fmt(t, 0)}</text>
          </g>
        ))}
        {rotulos.map((r, i) => (i % passo === 0 || i === n - 1) && (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === n - 1 ? 'end' : 'middle'} className="eixo">{r}</text>
        ))}
        {area && <path d={area} fill={faixa.cor || 'rgba(18,113,91,0.15)'} />}
        {series.map((s) => (
          <g key={s.nome}>
            <path d={caminho(s.valores)} fill="none" stroke={s.cor} strokeWidth={s.largura || 2}
              strokeDasharray={s.tracejado ? '6 4' : undefined} strokeLinejoin="round" />
            {s.destaque != null && s.valores[s.destaque] != null && (
              <circle cx={x(s.destaque)} cy={y(s.valores[s.destaque])} r="6" fill={s.cor} stroke="#fff" strokeWidth="2" />
            )}
          </g>
        ))}
        {foco != null && (
          <g>
            <line x1={x(foco)} x2={x(foco)} y1={M.t} y2={H - M.b} stroke="#B9C3BD" />
            {series.map((s) => s.valores[foco] != null && (
              <circle key={s.nome} cx={x(foco)} cy={y(s.valores[foco])} r="4" fill={s.cor} />
            ))}
          </g>
        )}
      </svg>
      {foco != null && (
        <div className="dica" style={{ left: `${(x(foco) / L) * 100}%` }}>
          <strong>{rotulos[foco]}</strong>
          {series.map((s) => s.valores[foco] != null && (
            <span key={s.nome}><i style={{ background: s.cor }} />{s.nome}: {fmt(s.valores[foco])} {unidade}</span>
          ))}
          {faixa && faixa.sup[foco] != null && foco > 0 && faixa.inf[foco] !== faixa.sup[foco] && (
            <span className="legenda">faixa 80%: {fmt(faixa.inf[foco])}–{fmt(faixa.sup[foco])}</span>
          )}
        </div>
      )}
      {legenda && (
        <div className="legenda-g">
          {series.map((s) => (
            <span key={s.nome}><i style={{ background: s.cor }} className={s.tracejado ? 'tr' : ''} />{s.nome}</span>
          ))}
        </div>
      )}
    </div>
  );
}
