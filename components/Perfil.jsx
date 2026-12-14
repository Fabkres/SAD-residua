'use client';
// Perfil do coletor: pontos, nível, histórico e bonificações que podem ser solicitadas.
import { useCallback, useEffect, useState } from 'react';

const hm = (iso) => iso.slice(11, 16);
const dm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);

export default function Perfil({ coletor, caminhao, onSair, onSaldo }) {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');

  const carregar = useCallback(async () => {
    try {
      const r = await fetch('/api/perfil?coletor=' + encodeURIComponent(coletor.id), { cache: 'no-store' });
      if (!r.ok) throw new Error();
      const j = await r.json();
      setDados(j); setErro('');
      onSaldo(j.perfil.saldo);
    } catch { setErro('Sem conexão com o painel. Os pontos aparecem quando a conexão voltar.'); }
  }, [coletor.id, onSaldo]);

  useEffect(() => { carregar(); }, [carregar]);

  async function solicitar(b) {
    setMsg('');
    const r = await fetch('/api/bonificacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coletor_id: coletor.id, bonus_id: b.id }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setMsg(r && r.ok ? `Solicitação enviada: ${b.titulo}. Aguarde a aprovação da supervisão.` : j.erro || 'Não foi possível enviar agora.');
    carregar();
  }

  const p = dados?.perfil;
  const iniciais = (coletor.nome || coletor.id).split(/[\s-]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
  const prog = p && p.proximo ? Math.min(100, ((p.ganhos - p.nivel.minimo) / (p.proximo.minimo - p.nivel.minimo)) * 100) : 100;

  return (
    <div className="pf">
      <section className="pf-topo">
        <div className="pf-av" aria-hidden="true">{iniciais}</div>
        <div className="pf-id">
          <h1>{coletor.nome || coletor.id}</h1>
          <span>ID {coletor.id} · {caminhao} · seu nome não é enviado ao painel</span>
        </div>
        <button type="button" className="btn-sec" onClick={onSair}>Sair</button>
      </section>

      {erro && <p className="pf-erro">{erro}</p>}

      {p && (
        <>
          <section className="pf-kpis">
            <div className="pf-saldo"><span>Saldo de pontos</span><b className="mono">{p.saldo}</b><small>{p.ganhos} ganhos · {p.gastos} usados</small></div>
            <div><span>Hoje</span><b className="mono">+{p.hoje.pontos}</b><small>{p.hoje.registros} registros</small></div>
            <div><span>Registros com foto</span><b className="mono">{p.registros ? Math.round((p.comFoto / p.registros) * 100) : 0}%</b><small>{p.comFoto} de {p.registros}</small></div>
          </section>

          <section className="pf-cartao">
            <div className="pf-nivel">
              <span className="pf-selo">Nível {p.nivel.titulo}</span>
              <span>{p.proximo ? `Faltam ${p.proximo.minimo - p.ganhos} pontos para ${p.proximo.titulo}` : 'Nível máximo'}</span>
            </div>
            <div className="tb-barra"><div style={{ width: `${prog}%` }} /></div>
            <p className="pf-regra">Ganhe <b>10 pontos</b> a cada registro com foto. A mesma lixeira não pontua de novo em 30 minutos.</p>
          </section>

          <section className="pf-cartao">
            <h2>Bonificações</h2>
            <div className="pf-bonus">
              {dados.bonificacoes.map((b) => {
                const pode = p.saldo >= b.custo;
                return (
                  <div key={b.id} className={'pf-b' + (pode ? ' pode' : '')}>
                    <strong>{b.titulo}</strong>
                    <span>{b.descricao}</span>
                    <div className="pf-b-pe">
                      <b className="mono">{b.custo} pts</b>
                      <button type="button" className="tb-entrar pf-sol" disabled={!pode} onClick={() => solicitar(b)}>{pode ? 'Solicitar' : `Faltam ${b.custo - p.saldo}`}</button>
                    </div>
                  </div>
                );
              })}
            </div>
            {msg && <p className="pf-msg" role="status">{msg}</p>}
          </section>

          <div className="pf-duas">
            <section className="pf-cartao">
              <h2>Minhas solicitações</h2>
              {p.resgates.length ? (
                <ul className="pf-lista">{p.resgates.map((r) => (
                  <li key={r.id}><span>{r.bonus}<small>{dm(r.data_hora)} · {r.custo} pts</small></span><span className={'pf-st ' + r.status}>{r.status}</span></li>
                ))}</ul>
              ) : <p className="pf-vazio">Nenhuma solicitação ainda.</p>}
            </section>
            <section className="pf-cartao">
              <h2>Últimos registros</h2>
              {p.historico.length ? (
                <ul className="pf-lista">{p.historico.map((r) => (
                  <li key={r.id}><span><span><span className="mono">{r.lixeira}</span> · {r.bairro}</span><small>{dm(r.data_hora)} {hm(r.data_hora)} · {r.status}{r.com_foto ? ' · com foto' : ''}</small></span><b className="mono">+{r.pontos}</b></li>
                ))}</ul>
              ) : <p className="pf-vazio">Seus registros aparecem aqui.</p>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
