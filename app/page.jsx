'use client';
// App do motorista (tablet no caminhão).
// Mostra a rota do caminhão, a parada atual e dois botões: VAZIA e CHEIA.
// Um toque registra o status, tira a foto pela câmera, pega GPS, data e hora e envia ao painel do gestor
// (residua-admin) pela rede local. Sem conexão, guarda no tablet e reenvia depois.
import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Perfil from '@/components/Perfil';

// Mapa com ruas reais (OpenStreetMap). Carrega só no navegador.
const MapaRua = dynamic(() => import('@/components/MapaRua'), { ssr: false });

const CHAVE_CAMINHAO = 'residua-caminhao';
const CHAVE_COLETOR = 'residua-coletor';
const CHAVE_FILA = 'residua-fila';
const RAIO_M = 200;

const ler = (k, padrao) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch { return padrao; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function distM(a, b, c, d) {
  const R = 6371000, r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export default function Tablet() {
  const [coletor, setColetor] = useState(null);
  const [aba, setAba] = useState('rota');
  const [caminhao, setCaminhao] = useState(null);
  const [pronto, setPronto] = useState(false);
  const [frota, setFrota] = useState([]);
  const [info, setInfo] = useState(null);
  const [rota, setRota] = useState(null);
  const [ordem, setOrdem] = useState([]);
  const [gps, setGps] = useState(null);
  const [gpsErro, setGpsErro] = useState(false);
  const [camera, setCamera] = useState('ligando');
  const [fotografando, setFotografando] = useState(false);
  const disparo = useRef(null);
  const [pontos, setPontos] = useState(0);
  const [aviso, setAviso] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [fila, setFila] = useState([]);
  const video = useRef(null);
  const iniciado = useRef(false);

  // ---------- início: caminhão salvo no tablet
  useEffect(() => {
    setColetor(ler(CHAVE_COLETOR, null));
    setCaminhao(ler(CHAVE_CAMINHAO, null));
    setFila(ler(CHAVE_FILA, []));
    setPronto(true);
    fetch('/api/rota').then((r) => r.json()).then((j) => setFrota(j.frota)).catch(() => {});
  }, []);

  const [semPainel, setSemPainel] = useState(false);
  const carregarRota = useCallback(async (c) => {
    let j;
    try {
      const r = await fetch('/api/rota?caminhao=' + encodeURIComponent(c), { cache: 'no-store' });
      if (!r.ok) throw new Error('painel');
      j = await r.json();
      gravar('residua-rota-' + c, j);   // guarda a última rota para usar sem conexão
      setSemPainel(false);
    } catch {
      j = ler('residua-rota-' + c, null);
      setSemPainel(true);
      if (!j) { setInfo(null); setRota(null); return; }
    }
    setInfo(j); setFrota(j.frota);
    setRota(j.rota && j.rota.paradas.length ? j.rota : null);
    setOrdem(j.rota ? j.rota.paradas.map((p) => p.lixeira) : []);
  }, []);

  useEffect(() => {
    if (!caminhao || !coletor) return;
    carregarRota(caminhao);
    fetch('/api/perfil?coletor=' + encodeURIComponent(coletor.id)).then((r) => r.json()).then((j) => setPontos(j.perfil?.saldo || 0)).catch(() => {});
    if (iniciado.current) return;
    iniciado.current = true;
    ligarCamera();
    ligarGPS();
  }, [caminhao, coletor, carregarRota]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- câmera (a câmera traseira do tablet faz o papel da câmera do caminhão)
  async function ligarCamera() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem https');
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      video.current.srcObject = s;
      setCamera('ok');
    } catch { setCamera('erro'); }
  }

  // Foto com "carimbo", como um registro de ponto: data, hora, GPS, caminhão, lixeira e status
  // ficam gravados na própria imagem. Só a câmera ao vivo é usada (não há opção de galeria).
  // Ao tocar em VAZIA ou CHEIA, a câmera abre em tela cheia e o coletor bate a foto no botão.
  // Devolve a foto, ou 'cancelado' se ele desistir.
  async function tirarFoto(carimbo) {
    const v = video.current;
    if (camera !== 'ok' || !v) return null;
    setFotografando(true);
    await v.play().catch(() => {});
    const resposta = await new Promise((r) => { disparo.current = r; });
    disparo.current = null;
    if (resposta === 'cancelar') { setFotografando(false); return 'cancelado'; }
    // data e hora do carimbo = momento em que a foto foi batida
    const t = new Date(); const d2 = (n) => String(n).padStart(2, '0');
    carimbo.data = `${d2(t.getDate())}/${d2(t.getMonth() + 1)}/${t.getFullYear()}`;
    carimbo.hora = `${d2(t.getHours())}:${d2(t.getMinutes())}:${d2(t.getSeconds())}`;
    const foto = await desenharFoto(carimbo);
    setFotografando(false);
    return foto;
  }

  function desenharFoto(carimbo) {
    return new Promise((ok) => {
      const v = video.current;
      if (!v?.videoWidth) return ok(null);
      const c = document.createElement('canvas');
      const W = 1024;
      c.width = W; c.height = Math.round((W * v.videoHeight) / v.videoWidth);
      const g = c.getContext('2d');
      g.drawImage(v, 0, 0, c.width, c.height);

      const linhas = [
        `${carimbo.data}  ${carimbo.hora}`,
        carimbo.gps,
        `${carimbo.caminhao} · ${carimbo.lixeira} · ${carimbo.bairro}`,
      ];
      const fs = Math.round(W / 34), pad = Math.round(fs * 0.8), alt = fs * 1.45;
      const faixa = pad * 2 + alt * linhas.length;
      g.fillStyle = 'rgba(14, 59, 46, 0.82)';
      g.fillRect(0, c.height - faixa, c.width, faixa);
      g.fillStyle = '#FFFFFF';
      g.textBaseline = 'top';
      linhas.forEach((t, k) => {
        g.font = `${k === 0 ? 700 : 500} ${k === 0 ? fs * 1.15 : fs}px monospace`;
        g.fillText(t, pad, c.height - faixa + pad + k * alt);
      });
      // Selo do status no canto superior
      const selo = carimbo.status === 'cheia' ? 'CHEIA' : 'VAZIA';
      g.font = `800 ${fs * 1.3}px sans-serif`;
      const lw = g.measureText(selo).width + pad * 2;
      g.fillStyle = carimbo.status === 'cheia' ? '#C2521F' : '#F6E7C8';
      g.fillRect(pad, pad, lw, fs * 2.1);
      g.fillStyle = carimbo.status === 'cheia' ? '#FFFFFF' : '#15201B';
      g.fillText(selo, pad * 2, pad + fs * 0.4);
      // Marca do sistema
      g.font = `700 ${fs}px sans-serif`;
      g.fillStyle = 'rgba(255,255,255,0.9)';
      const marca = 'residua';
      g.fillText(marca, c.width - g.measureText(marca).width - pad, pad + fs * 0.5);
      c.toBlob((b) => ok(b), 'image/jpeg', 0.75);
    });
  }

  // ---------- GPS
  function ligarGPS() {
    if (!navigator.geolocation) { setGpsErro(true); return; }
    navigator.geolocation.watchPosition(
      (p) => { setGps({ lat: p.coords.latitude, lon: p.coords.longitude, prec: Math.round(p.coords.accuracy) }); setGpsErro(false); },
      () => setGpsErro(true),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  }

  // ---------- parada atual: a mais próxima pelo GPS (até 200 m) ou a próxima da lista
  const parada = (id) => rota?.paradas.find((p) => p.lixeira === id);
  const pendentes = rota ? ordem.map(parada).filter((p) => p && !p.feita) : [];
  let perto = null;
  if (gps) for (const p of pendentes) {
    const d = distM(gps.lat, gps.lon, p.lat, p.lon);
    if (d <= RAIO_M && (!perto || d < perto.d)) perto = { p, d };
  }
  const atual = perto ? perto.p : pendentes[0] || null;
  const feitas = rota ? rota.paradas.filter((p) => p.feita).length : 0;

  // ---------- envio (com fila se o painel estiver fora do ar)
  async function enviarForm(item) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(item.campos)) if (v != null) fd.append(k, v);
    if (item.foto) fd.append('foto', await (await fetch(item.foto)).blob(), 'foto.jpg');
    const r = await fetch('/api/relatos', { method: 'POST', body: fd });
    const j = await r.json();
    if (!r.ok) throw Object.assign(new Error(j.erro || 'Falha no envio'), { definitivo: r.status === 400 });
    return j;
  }

  const blobParaDataUrl = (b) => new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(b); });

  async function registrar(status) {
    if (!atual || enviando) return;
    setEnviando(true);
    const agora = new Date();
    const doisD = (n) => String(n).padStart(2, '0');
    const carimbo = {
      data: `${doisD(agora.getDate())}/${doisD(agora.getMonth() + 1)}/${agora.getFullYear()}`,
      hora: `${doisD(agora.getHours())}:${doisD(agora.getMinutes())}:${doisD(agora.getSeconds())}`,
      gps: gps ? `GPS ${gps.lat.toFixed(5)}, ${gps.lon.toFixed(5)}  ±${gps.prec} m` : 'GPS indisponível',
      caminhao, lixeira: atual.lixeira, bairro: atual.bairro, status,
    };
    const foto = await tirarFoto(carimbo);
    if (foto === 'cancelado') { setEnviando(false); return; }
    const fotoUrl = foto ? await blobParaDataUrl(foto) : null;
    const local = new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    const item = {
      campos: { coletor_id: coletor.id, caminhao, lixeira: atual.lixeira, status, lat: gps?.lat, lon: gps?.lon, precisao: gps?.prec,
        hora_foto: local, origem: perto ? 'gps' : gps ? 'gps_longe' : 'lista' },
      foto: fotoUrl,
    };
    const comprovante = { foto: fotoUrl, quando: `${carimbo.data} ${carimbo.hora}` };
    setHistorico((h) => [{ ...comprovante, lixeira: atual.lixeira, status }, ...h].slice(0, 6));
    // Marca como feita na hora: o motorista segue viagem sem esperar a rede
    setRota((r) => ({ ...r, paradas: r.paradas.map((p) => (p.lixeira === atual.lixeira ? { ...p, feita: true, status } : p)) }));
    try {
      const j = await enviarForm(item);
      setPontos(j.pontos);
      setAviso({ t: `${status === 'cheia' ? 'CHEIA' : 'VAZIA'} · ${atual.lixeira}`, s: j.mensagem, ...comprovante });
    } catch (e) {
      if (!e.definitivo) {
        const nova = [...fila, item].slice(-30);
        setFila(nova); gravar(CHAVE_FILA, nova);
        setAviso({ t: 'Guardado no tablet', s: 'Sem conexão com o painel. Envio automático quando voltar.', ...comprovante });
      } else setAviso({ t: 'Não enviado', s: e.message });
    }
    setTimeout(() => { setAviso(null); setEnviando(false); }, comprovante.foto ? 2200 : 1300);
  }

  // Tenta reenviar a fila a cada 20 s
  useEffect(() => {
    if (!fila.length) return;
    const t = setInterval(async () => {
      const resto = [];
      for (const item of fila) { try { const j = await enviarForm(item); setPontos(j.pontos); } catch (e) { if (!e.definitivo) resto.push(item); } }
      setFila(resto); gravar(CHAVE_FILA, resto);
    }, 20000);
    return () => clearInterval(t);
  }, [fila]); // eslint-disable-line react-hooks/exhaustive-deps

  function pular() {
    if (!atual) return;
    setOrdem((o) => o.filter((id) => id !== atual.lixeira).concat(atual.lixeira));
  }

  function escolher(c) { gravar(CHAVE_CAMINHAO, c); setCaminhao(c); }
  function entrar(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    // O nome fica só neste tablet (perfil do coletor). Para o painel vai apenas o ID.
    const nome = String(f.get('nome') || '').trim();
    const id = String(f.get('codigo') || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9-]{3,20}$/.test(id)) return;
    const c = { id, nome };
    gravar(CHAVE_COLETOR, c); setColetor(c);
  }
  function sair() {
    try { localStorage.removeItem(CHAVE_COLETOR); localStorage.removeItem(CHAVE_CAMINHAO); } catch {}
    setColetor(null); setCaminhao(null); setAba('rota'); setPontos(0);
  }

  // ---------- telas
  if (!pronto) return null;

  if (!coletor) {
    return (
      <div className="tb">
        <Topo />
        <form className="tb-escolha tb-login" onSubmit={entrar}>
          <h1>Entrar</h1>
          <p>Use o seu ID de coletor para acumular pontos. O painel do gestor vê apenas o ID.</p>
          <label htmlFor="codigo">ID do coletor</label>
          <input id="codigo" name="codigo" required autoCapitalize="characters" pattern="[A-Za-z0-9\-]{3,20}" placeholder="Ex.: COL-1042" />
          <label htmlFor="nome">Como quer ser chamado <span className="tb-opc">(opcional, fica só neste tablet)</span></label>
          <input id="nome" name="nome" autoComplete="nickname" placeholder="Ex.: Maria" />
          <button type="submit" className="tb-entrar">Entrar</button>
        </form>
      </div>
    );
  }

  if (!caminhao) {
    const nomes = frota.length ? frota : Array.from({ length: 12 }, (_, k) => `Caminhão ${String(k + 1).padStart(2, '0')}`);
    return (
      <div className="tb">
        <Topo />
        <div className="tb-escolha">
          <h1>Olá, {coletor.nome ? coletor.nome.split(' ')[0] : coletor.id}. Qual é o seu caminhão hoje?</h1>
          <p>Escolha uma vez. O tablet guarda a escolha.</p>
          <div className="tb-grade">{nomes.map((c) => <button key={c} type="button" onClick={() => escolher(c)}>{c}</button>)}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="tb">
      <Topo>
        <nav className="tb-abas" aria-label="Seções">
          <button type="button" aria-pressed={aba === 'rota'} onClick={() => setAba('rota')}>Rota</button>
          <button type="button" aria-pressed={aba === 'perfil'} onClick={() => setAba('perfil')}>Meu perfil</button>
        </nav>
        <button type="button" className="tb-trocar" onClick={() => setCaminhao(null)}>{caminhao}</button>
        <button type="button" className="tb-pontos" onClick={() => setAba('perfil')} aria-label="Ver meus pontos"><b>{pontos}</b><span>pontos</span></button>
      </Topo>

      {aba === 'perfil' ? (
        <Perfil coletor={coletor} caminhao={caminhao} onSair={sair} onSaldo={setPontos} />
      ) : (
      <div className="tb-layout">
        <div className="tb-mapa">
          {rota ? <MapaRua rota={rota} atual={atual} gps={gps} reserva={<Mapa rota={rota} atual={atual} gps={gps} />} /> : <div className="tb-mapa-vazio">Sem rota</div>}
        </div>

        <div className="tb-painel">
          {!rota && semPainel ? (
            <div className="tb-vazio">
              <h2>Sem conexão com o painel</h2>
              <p>Confira se o painel do gestor está ligado no computador e se o tablet está na mesma rede Wi-Fi.</p>
              <button type="button" className="btn-sec" style={{ alignSelf: 'center' }} onClick={() => carregarRota(caminhao)}>Tentar de novo</button>
            </div>
          ) : !rota ? (
            <div className="tb-vazio">
              <h2>Sem rota hoje para o {caminhao}</h2>
              <p>{info ? `O plano usa ${info.caminhoes} caminhões. Este fica de reserva.` : 'Carregando…'} Toque no nome do caminhão, no alto, para trocar.</p>
            </div>
          ) : (
            <>
              <div>
                <div className="tb-prog"><span>{atual ? `Parada ${feitas + 1} de ${rota.paradas.length}` : 'Rota concluída'}</span><span className="mono">{feitas}/{rota.paradas.length}</span></div>
                <div className="tb-barra"><div style={{ width: `${(feitas / rota.paradas.length) * 100}%` }} /></div>
              </div>

              <div className="tb-parada">
                <span className="tb-rot">{atual ? (perto ? 'Você está nesta lixeira' : 'Próxima parada') : 'Fim da rota'}</span>
                {atual ? (
                  <>
                    <div className="tb-id"><span className="mono">{atual.lixeira}</span> · {atual.bairro}</div>
                    <div className="tb-linha"><span className={'pri ' + atual.prioridade}>Prioridade {atual.prioridade}</span><span>{atual.motivo}</span></div>
                    <div className="tb-acoes">
                      <a className="btn-sec" href={`https://www.google.com/maps/dir/?api=1&destination=${atual.lat},${atual.lon}`} target="_blank" rel="noopener noreferrer">Navegar</a>
                      <button type="button" className="btn-sec" onClick={pular}>Pular</button>
                    </div>
                  </>
                ) : <div className="tb-id">Todas as paradas informadas</div>}
              </div>

              {atual && (
                <div className="tb-botoes">
                  <button type="button" className="tb-grande vazia" disabled={enviando} onClick={() => registrar('vazia')}>VAZIA<small>pouco lixo</small></button>
                  <button type="button" className="tb-grande cheia" disabled={enviando} onClick={() => registrar('cheia')}>CHEIA<small>precisa coletar</small></button>
                </div>
              )}

              <div className="tb-status">
                <div className="tb-chips">
                  <span className={'tb-chip ' + (gps ? 'ok' : 'alerta')}><i />{gps ? (perto ? `GPS · ${Math.round(perto.d)} m da lixeira` : `GPS ligado · ±${gps.prec} m`) : gpsErro ? 'Sem GPS: segue a lista' : 'Procurando GPS…'}</span>
                  <span className={'tb-chip ' + (camera === 'ok' ? 'ok' : 'alerta')}><i />{camera === 'ok' ? 'Câmera pronta' : camera === 'erro' ? 'Sem câmera: envio não pontua' : 'Ligando câmera…'}</span>
                  {semPainel && <span className="tb-chip alerta"><i />Sem conexão: usando a última rota</span>}
                  {fila.length > 0 && <span className="tb-chip alerta"><i />{fila.length} aguardando envio</span>}
                </div>
              </div>

              {historico.length > 0 && (
                <div className="tb-hist">
                  <span className="tb-rot">Meus registros</span>
                  <div className="tb-hist-lista">
                    {historico.map((h, k) => (
                      <figure key={k}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {h.foto ? <img src={h.foto} alt={`Registro ${h.lixeira}`} /> : <div className="tb-hist-sem">sem foto</div>}
                        <figcaption><span className="mono">{h.lixeira}</span> · {h.quando.slice(11)}</figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              )}

              <div className="tb-proximas">
                <span className="tb-rot">Próximas paradas</span>
                <ol>
                  {pendentes.filter((p) => p !== atual).slice(0, 4).map((p) => (
                    <li key={p.lixeira}><span className="mono tb-n">{String(p.ordem).padStart(2, '0')}</span><span className="tb-b">{p.lixeira} · {p.bairro}</span><span className={'pri ' + p.prioridade}>{p.prioridade}</span></li>
                  ))}
                </ol>
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Visor da câmera: fica no canto para o motorista ver o que vai ser fotografado */}
      <video ref={video} className={'tb-video' + (fotografando ? ' visivel' : '')} autoPlay muted playsInline aria-label="Imagem da câmera" />
      {fotografando && (
        <div className="tb-camera-ui">
          <span className="tb-camera-dica">Enquadre a lixeira e toque para fotografar</span>
          <div className="tb-camera-botoes">
            <button type="button" className="tb-camera-cancelar" onClick={() => disparo.current?.('cancelar')}>Cancelar</button>
            <button type="button" className="tb-disparo" aria-label="Tirar foto" onClick={() => disparo.current?.('foto')} />
            <span className="tb-camera-vazio" />
          </div>
        </div>
      )}

      {aviso && (
        <div className="tb-aviso" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {aviso.foto && <img className="tb-comprovante" src={aviso.foto} alt="Foto registrada com data, hora e GPS" />}
          {aviso.t}
          <small>{aviso.quando ? `${aviso.quando} · ` : ''}{aviso.s}</small>
        </div>
      )}
    </div>
  );
}

function Topo({ children }) {
  return (
    <header className="tb-topo">
      <div className="logo" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#DCEFE7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="18" r="2.5" /><circle cx="19" cy="6" r="2.5" /><path d="M7.5 18H14a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6.5" /></svg>
      </div>
      <span className="tb-nome">residua</span>
      {children}
    </header>
  );
}

/** Mapa esquemático da rota (não precisa de internet). */
function Mapa({ rota, atual, gps }) {
  const W = 600, H = 600, m = 40;
  const ps = rota.paradas;
  const lats = ps.map((p) => p.lat), lons = ps.map((p) => p.lon);
  const la0 = Math.min(...lats), la1 = Math.max(...lats), lo0 = Math.min(...lons), lo1 = Math.max(...lons);
  const k = Math.cos((((la0 + la1) / 2) * Math.PI) / 180);
  const esc = Math.min((W - 2 * m) / Math.max((lo1 - lo0) * k, 1e-6), (H - 2 * m) / Math.max(la1 - la0, 1e-6));
  const ox = (W - (lo1 - lo0) * k * esc) / 2, oy = (H - (la1 - la0) * esc) / 2;
  const X = (p) => ox + (p.lon - lo0) * k * esc;
  const Y = (p) => oy + (la1 - p.lat) * esc;
  const gpsDentro = gps && gps.lat >= la0 - 0.01 && gps.lat <= la1 + 0.01 && gps.lon >= lo0 - 0.01 && gps.lon <= lo1 + 0.01;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Mapa da rota com as paradas numeradas">
      <polyline points={ps.map((p) => `${X(p)},${Y(p)}`).join(' ')} fill="none" stroke="#1D5FA8" strokeWidth="4" strokeLinejoin="round" opacity="0.6" />
      {ps.map((p) => {
        const eAtual = atual && p.lixeira === atual.lixeira;
        const cor = eAtual ? '#1D5FA8' : p.feita ? '#D9DFDA' : p.prioridade === 'alta' ? '#C2521F' : '#EDC27A';
        const r = eAtual ? 22 : 15;
        return (
          <g key={p.lixeira}>
            {eAtual && <circle cx={X(p)} cy={Y(p)} r={32} fill="#1D5FA8" opacity="0.18" />}
            <circle cx={X(p)} cy={Y(p)} r={r} fill={cor} stroke={eAtual ? '#fff' : '#15201B'} strokeWidth={eAtual ? 4 : 1.5} />
            <text x={X(p)} y={Y(p) + 5} textAnchor="middle" className="tb-mapa-n" fill={eAtual || cor === '#C2521F' ? '#fff' : '#15201B'}>{p.ordem}</text>
          </g>
        );
      })}
      {gpsDentro && <circle cx={X(gps)} cy={Y(gps)} r="10" fill="#0E3B2E" stroke="#fff" strokeWidth="3" />}
      <text x={W - 12} y={H - 12} textAnchor="end" className="tb-mapa-leg">Norte ↑ · posições aproximadas</text>
    </svg>
  );
}
