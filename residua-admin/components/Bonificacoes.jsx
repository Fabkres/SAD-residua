'use client';
// Solicitações de bonificação feitas pelos coletores no tablet.
// A lista mostra só o ID. O gestor abre a solicitação para ver quem é e decidir.
import { useEffect, useState } from 'react';
import { dataBR, hora } from '@/lib/dados';
import Foto from '@/components/Foto';

export default function Bonificacoes() {
  const [lista, setLista] = useState([]);
  const [aberta, setAberta] = useState(null);
  const buscar = () => fetch('/api/bonificacoes', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then(setLista).catch(() => {});
  useEffect(() => { buscar(); const t = setInterval(buscar, 15000); return () => clearInterval(t); }, []);

  async function decidir(id, status) {
    await fetch('/api/bonificacoes', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    setAberta(null);
    buscar();
  }
  const pend = lista.filter((x) => x.status === 'pendente').length;

  return (
    <div className="cartao">
      <div className="titulo-linha"><h2>Bonificações solicitadas</h2><span className="legenda">{pend} pendente{pend === 1 ? '' : 's'}</span></div>
      {!lista.length ? <p className="legenda">Nenhuma solicitação. Os coletores solicitam pelo perfil no tablet.</p> : (
        <ul className="lista">
          {lista.slice(0, 8).map((b) => (
            <li key={b.id} className="bon">
              <div>
                <strong className="mono">{b.coletor_id}</strong>
                <span className="legenda">{b.bonus} · {b.custo} pts · {dataBR(b.data_hora)} {hora(b.data_hora)}</span>
              </div>
              <span className="bon-acoes">
                {b.status !== 'pendente' && <span className={'pri ' + (b.status === 'aprovado' ? 'ok' : 'alta')}>{b.status}</span>}
                <button type="button" className={(b.status === 'pendente' ? 'btn' : 'btn-sec') + ' btn-p'} onClick={() => setAberta(b)}>
                  {b.status === 'pendente' ? 'Analisar' : 'Detalhes'}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {aberta && <DetalheSolicitacao item={aberta} onFechar={() => setAberta(null)} onDecidir={decidir} />}
    </div>
  );
}

function DetalheSolicitacao({ item, onFechar, onDecidir }) {
  const [c, setC] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    fetch('/api/coletor?id=' + encodeURIComponent(item.coletor_id), { cache: 'no-store' })
      .then((r) => r.json()).then(setC).catch(() => setErro('Não foi possível carregar os dados do coletor.'));
    const esc = (e) => e.key === 'Escape' && onFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [item.coletor_id, onFechar]);

  // Saldo sem contar esta solicitação; pedidos recusados devolvem os pontos.
  const usados = c ? c.resgates.filter((r) => r.id !== item.id && r.status !== 'recusado').reduce((s, r) => s + r.custo, 0) : 0;
  const disponivel = c ? c.ganhos - usados : 0;
  const depois = disponivel - item.custo;
  const taxaFoto = c && c.registros ? Math.round((c.comFoto / c.registros) * 100) : 0;
  const anteriores = c ? c.resgates.filter((r) => r.id !== item.id) : [];
  const desde = c?.desde ? new Date(c.desde + '-01T12:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : null;

  return (
    <div className="modal-fundo" onClick={onFechar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-tit" onClick={(e) => e.stopPropagation()}>
        <div className="modal-cab">
          <div>
            <span className="legenda">Solicitação de bonificação</span>
            <h2 id="modal-tit">{item.bonus}</h2>
          </div>
          <button type="button" className="modal-x" onClick={onFechar} aria-label="Fechar">×</button>
        </div>

        {erro && <p className="legenda">{erro}</p>}
        {!c && !erro && <p className="legenda">Carregando…</p>}
        {c && (
          <div className="modal-corpo">
            <section className="md-pessoa">
              <div className="md-avatar">{(c.nome || c.id).split(' ').map((p) => p[0]).slice(0, 2).join('')}</div>
              <div>
                <strong className="md-nome">{c.nome || 'Coletor não cadastrado'}</strong>
                <span className="legenda"><span className="mono">{c.id}</span>{c.caminhao ? ` · ${c.caminhao}` : ''}{desde ? ` · na equipe desde ${desde}` : ''}</span>
              </div>
              <span className={'pri ' + (item.status === 'aprovado' ? 'ok' : item.status === 'recusado' ? 'alta' : 'normal')}>{item.status}</span>
            </section>

            <section className="md-numeros">
              <div><span className="legenda">Pedido</span><strong>{item.custo} pts</strong><span className="legenda">{dataBR(item.data_hora)} às {hora(item.data_hora)}</span></div>
              <div><span className="legenda">Saldo disponível</span><strong>{disponivel} pts</strong><span className="legenda">{c.ganhos} ganhos · {usados} usados</span></div>
              <div className={depois < 0 ? 'md-ruim' : ''}><span className="legenda">Saldo após aprovar</span><strong>{depois} pts</strong><span className="legenda">{depois < 0 ? 'pontos insuficientes' : 'saldo suficiente'}</span></div>
              <div className={taxaFoto < 80 ? 'md-alerta' : ''}><span className="legenda">Registros com foto</span><strong>{taxaFoto}%</strong><span className="legenda">{c.comFoto} de {c.registros} registros</span></div>
            </section>

            <section>
              <h3 className="md-sub">Fotos recentes</h3>
              {c.fotos.length ? (
                <div className="md-fotos">
                  {c.fotos.map((f, i) => (
                    <figure key={i}>
                      <Foto src={f.src} alt={`Lixeira ${f.status}`} />
                      <figcaption><span className={'pri ' + f.status}>{f.status}</span> {f.bairro}{f.data_hora ? ` · ${dataBR(f.data_hora)} ${hora(f.data_hora)}` : ''}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : <p className="legenda">Nenhuma foto enviada ainda.</p>}
            </section>

            <section>
              <h3 className="md-sub">Bonificações anteriores</h3>
              {anteriores.length ? (
                <ul className="lista">
                  {anteriores.map((r) => (
                    <li key={r.id}><span>{r.bonus} <span className="legenda">· {r.custo} pts · {dataBR(r.data_hora)}</span></span><span className={'pri ' + (r.status === 'aprovado' ? 'ok' : r.status === 'recusado' ? 'alta' : 'normal')}>{r.status}</span></li>
                  ))}
                </ul>
              ) : <p className="legenda">Primeira solicitação deste coletor.</p>}
            </section>
          </div>
        )}

        <div className="modal-rodape">
          {item.status === 'pendente' ? (
            <>
              <button type="button" className="btn-sec" onClick={() => onDecidir(item.id, 'recusado')}>Recusar</button>
              <button type="button" className="btn" disabled={!c || depois < 0} onClick={() => onDecidir(item.id, 'aprovado')}>Aprovar bonificação</button>
            </>
          ) : <button type="button" className="btn-sec" onClick={onFechar}>Fechar</button>}
        </div>
      </div>
    </div>
  );
}
