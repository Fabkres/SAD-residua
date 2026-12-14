'use client';
// Mapa com as ruas de Aracaju (OpenStreetMap) e a rota do caminhão traçada pelas ruas.
// O traçado vem do serviço público OSRM; sem internet, usa linhas retas entre as paradas
// e, se nem o mapa carregar, mostra o mapa simplificado (prop "reserva").
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const OSRM = 'https://router.project-osrm.org/route/v1/driving/';

function icone(p, eAtual) {
  const cls = eAtual ? 'atual' : p.feita ? 'feita' : p.prioridade;
  const t = eAtual ? 38 : 28;
  return L.divIcon({ className: '', html: `<div class="mk ${cls}" style="width:${t}px;height:${t}px">${p.ordem}</div>`, iconSize: [t, t], iconAnchor: [t / 2, t / 2] });
}

export default function MapaRua({ rota, atual, gps, reserva }) {
  const caixa = useRef(null);
  const mapa = useRef(null);
  const camadas = useRef({});
  const [falhou, setFalhou] = useState(typeof navigator !== 'undefined' && navigator.onLine === false);
  const [tracado, setTracado] = useState('carregando');
  const chave = rota.paradas.map((p) => p.lixeira).join(',');

  // Cria o mapa uma vez
  useEffect(() => {
    if (falhou || mapa.current) return;
    try {
      const m = L.map(caixa.current, { zoomControl: true, attributionControl: true });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m);
      camadas.current.linha = L.layerGroup().addTo(m);
      camadas.current.pontos = L.layerGroup().addTo(m);
      camadas.current.gps = L.layerGroup().addTo(m);
      mapa.current = m;
      m.fitBounds(rota.paradas.map((p) => [p.lat, p.lon]), { padding: [40, 40] });
      // O mapa nasce antes de a área ter tamanho final: recalcula quando a caixa muda de tamanho
      const ro = new ResizeObserver(() => m.invalidateSize());
      ro.observe(caixa.current);
      camadas.current.ro = ro;
    } catch { setFalhou(true); }
    return () => {
      camadas.current.ro?.disconnect();
      if (mapa.current) { mapa.current.remove(); mapa.current = null; }
    };
  }, [falhou]); // eslint-disable-line react-hooks/exhaustive-deps

  // Traçado pelas ruas (OSRM). Recalcula só quando a rota muda.
  useEffect(() => {
    if (falhou || !mapa.current) return;
    const ps = rota.paradas;
    const reta = () => {
      camadas.current.linha.clearLayers();
      L.polyline(ps.map((p) => [p.lat, p.lon]), { color: '#1D5FA8', weight: 4, opacity: 0.7, dashArray: '8 8' }).addTo(camadas.current.linha);
    };
    reta();
    setTracado('carregando');
    const ctrl = new AbortController();
    const url = OSRM + ps.map((p) => `${p.lon},${p.lat}`).join(';') + '?overview=full&geometries=geojson';
    fetch(url, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j) => {
        const coords = j.routes?.[0]?.geometry?.coordinates;
        if (!coords) throw new Error('sem rota');
        camadas.current.linha.clearLayers();
        L.polyline(coords.map(([lon, lat]) => [lat, lon]), { color: '#1D5FA8', weight: 6, opacity: 0.85 }).addTo(camadas.current.linha);
        setTracado('ruas');
      })
      .catch((e) => { if (e.name !== 'AbortError') setTracado('reta'); });
    return () => ctrl.abort();
  }, [chave, falhou]); // eslint-disable-line react-hooks/exhaustive-deps

  // Paradas: atualiza cores quando a parada atual ou o andamento mudam
  useEffect(() => {
    if (falhou || !mapa.current) return;
    const g = camadas.current.pontos;
    g.clearLayers();
    for (const p of rota.paradas) {
      const eAtual = atual && p.lixeira === atual.lixeira;
      L.marker([p.lat, p.lon], { icon: icone(p, eAtual), zIndexOffset: eAtual ? 1000 : 0, title: `${p.ordem} · ${p.lixeira}` }).addTo(g);
    }
    if (atual) mapa.current.panTo([atual.lat, atual.lon], { animate: true });
  }, [rota, atual, falhou]);

  // Posição do caminhão
  useEffect(() => {
    if (falhou || !mapa.current) return;
    camadas.current.gps.clearLayers();
    if (gps) {
      L.circle([gps.lat, gps.lon], { radius: gps.prec || 20, color: '#0E3B2E', weight: 1, fillOpacity: 0.1 }).addTo(camadas.current.gps);
      L.circleMarker([gps.lat, gps.lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#0E3B2E', fillOpacity: 1 }).addTo(camadas.current.gps);
    }
  }, [gps, falhou]);

  if (falhou) return reserva;
  return (
    <div className="mapa-rua">
      <div ref={caixa} className="mapa-rua-mapa" role="application" aria-label="Mapa de Aracaju com a rota do caminhão" />
      <span className="mapa-rua-selo">{tracado === 'ruas' ? 'Rota pelas ruas' : tracado === 'reta' ? 'Rota aproximada (sem traçado)' : 'Calculando rota…'}</span>
    </div>
  );
}
