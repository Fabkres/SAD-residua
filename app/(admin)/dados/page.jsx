'use client';
import { useState } from 'react';
import { Cabecalho } from '@/components/ui';
import { previsao, eventos as eventosIniciais, dataBR } from '@/lib/dados';

const BAIRROS = Object.keys(previsao.populacao).sort((a, b) => a.localeCompare(b, 'pt-BR'));

/** Mesmas regras do back-end: colunas data,bairro,toneladas; data AAAA-MM-DD; bairro conhecido; 0 < t < 1000. */
function validarCSV(texto) {
  const linhas = texto.trim().split(/\r?\n/);
  const sep = linhas[0].includes(';') ? ';' : ',';
  const cab = linhas[0].split(sep).map((c) => c.trim().toLowerCase());
  const faltam = ['data', 'bairro', 'toneladas'].filter((c) => !cab.includes(c));
  if (faltam.length) return { ok: [], erros: [`Faltam as colunas: ${faltam.join(', ')}`] };
  const ok = [], erros = [];
  linhas.slice(1).forEach((l, k) => {
    const v = Object.fromEntries(l.split(sep).map((x, j) => [cab[j], x.trim()]));
    const n = k + 2;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.data || '')) return erros.push(`Linha ${n}: data inválida "${v.data}"`);
    if (!BAIRROS.includes(v.bairro)) return erros.push(`Linha ${n}: bairro desconhecido "${v.bairro}"`);
    const t = Number(String(v.toneladas).replace(',', '.'));
    if (!(t > 0 && t < 1000)) return erros.push(`Linha ${n}: toneladas fora do intervalo "${v.toneladas}"`);
    ok.push({ data: v.data, bairro: v.bairro, toneladas: t });
  });
  return { ok, erros };
}

export default function Dados() {
  const [csv, setCsv] = useState(null);
  const [pes, setPes] = useState({ data: previsao.ultima_data, bairro: BAIRROS[0], toneladas: '' });
  const [msgPes, setMsgPes] = useState(null);
  const [evs, setEvs] = useState(eventosIniciais);
  const [ev, setEv] = useState({ data: previsao.dias[0].data, bairro: BAIRROS[0], tipo: '', publico_estimado: '' });
  const [msgEv, setMsgEv] = useState(null);

  async function lerArquivo(e) {
    const f = e.target.files[0];
    if (!f) return setCsv(null);
    setCsv({ nome: f.name, ...validarCSV(await f.text()) });
  }

  function registrarPesagem(e) {
    e.preventDefault();
    const t = Number(pes.toneladas);
    if (!(t > 0 && t < 1000)) return setMsgPes({ ok: false, t: 'Toneladas precisam estar entre 0 e 1000.' });
    setMsgPes({ ok: true, t: `Pesagem válida: ${pes.bairro}, ${dataBR(pes.data)}, ${t} t.` });
  }

  function registrarEvento(e) {
    e.preventDefault();
    const p = Number(ev.publico_estimado);
    if (!(p > 0)) return setMsgEv({ ok: false, t: 'O público estimado precisa ser maior que zero.' });
    setEvs([...evs, { ...ev, tipo: ev.tipo || 'Evento', publico_estimado: p }].sort((a, b) => a.data.localeCompare(b.data)));
    setMsgEv({ ok: true, t: 'Evento adicionado à lista.' });
  }

  return (
    <>
      <Cabecalho titulo="Importação de dados" sub="Pesagens do aterro e agenda de eventos que alimentam a previsão." />

      <section className="grade-3">
        <div className="cartao form">
          <h2>Pesagens em CSV</h2>
          <p className="legenda">Colunas <code>data,bairro,toneladas</code>, data no formato AAAA-MM-DD.</p>
          <label htmlFor="arq">Arquivo</label>
          <input id="arq" type="file" accept=".csv,text/csv" onChange={lerArquivo} />
          {csv && (
            <div className={'retorno ' + (csv.erros.length && !csv.ok.length ? 'err' : 'ok')} role="status">
              {csv.nome}: {csv.ok.length} linhas válidas, {csv.erros.length} com problema.
              {csv.erros.slice(0, 4).map((x) => <div key={x}>{x}</div>)}
            </div>
          )}
          {csv && csv.ok.length > 0 && (
            <div className="tabela-caixa" style={{ maxHeight: 220, overflowY: 'auto' }}>
              <table className="tabela">
                <thead><tr><th>Data</th><th>Bairro</th><th className="num">t</th></tr></thead>
                <tbody>{csv.ok.slice(0, 20).map((r, k) => <tr key={k}><td className="mono">{r.data}</td><td>{r.bairro}</td><td className="num">{r.toneladas}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </div>

        <form className="cartao form" onSubmit={registrarPesagem}>
          <h2>Uma pesagem</h2>
          <label htmlFor="p-data">Data</label>
          <input id="p-data" type="date" value={pes.data} onChange={(e) => setPes({ ...pes, data: e.target.value })} required />
          <label htmlFor="p-bairro">Bairro</label>
          <select id="p-bairro" value={pes.bairro} onChange={(e) => setPes({ ...pes, bairro: e.target.value })}>{BAIRROS.map((b) => <option key={b}>{b}</option>)}</select>
          <label htmlFor="p-t">Toneladas</label>
          <input id="p-t" type="number" step="0.01" value={pes.toneladas} onChange={(e) => setPes({ ...pes, toneladas: e.target.value })} required />
          <button className="btn" type="submit">Conferir pesagem</button>
          {msgPes && <div className={'retorno ' + (msgPes.ok ? 'ok' : 'err')} role="status">{msgPes.t}</div>}
        </form>

        <form className="cartao form" onSubmit={registrarEvento}>
          <h2>Evento</h2>
          <label htmlFor="e-data">Data</label>
          <input id="e-data" type="date" value={ev.data} onChange={(e) => setEv({ ...ev, data: e.target.value })} required />
          <label htmlFor="e-bairro">Bairro</label>
          <select id="e-bairro" value={ev.bairro} onChange={(e) => setEv({ ...ev, bairro: e.target.value })}>{BAIRROS.map((b) => <option key={b}>{b}</option>)}</select>
          <label htmlFor="e-tipo">Tipo</label>
          <input id="e-tipo" type="text" maxLength={80} placeholder="Ex.: show na orla" value={ev.tipo} onChange={(e) => setEv({ ...ev, tipo: e.target.value })} />
          <label htmlFor="e-pub">Público estimado</label>
          <input id="e-pub" type="number" min="1" value={ev.publico_estimado} onChange={(e) => setEv({ ...ev, publico_estimado: e.target.value })} required />
          <button className="btn" type="submit">Adicionar evento</button>
          {msgEv && <div className={'retorno ' + (msgEv.ok ? 'ok' : 'err')} role="status">{msgEv.t}</div>}
          <h3 style={{ marginTop: 14 }}>Próximos eventos</h3>
          <ul className="lista">
            {evs.map((x, k) => <li key={k}><span>{x.tipo} · {x.bairro}</span><span className="mono">{dataBR(x.data)} · {Number(x.publico_estimado).toLocaleString('pt-BR')}</span></li>)}
          </ul>
        </form>
      </section>
    </>
  );
}
