'use client';
// Registros de campo: os de exemplo + os que chegam do tablet (/api/relatos), atualizados a cada 15 s.
import { useEffect, useState } from 'react';
import { relatos as exemplo } from '@/lib/dados';

export function useRelatos() {
  const [doApp, setDoApp] = useState([]);
  useEffect(() => {
    let vivo = true;
    const buscar = () => fetch('/api/relatos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => { if (vivo && Array.isArray(j)) setDoApp(j); })
      .catch(() => {});
    buscar();
    const t = setInterval(buscar, 15000);
    return () => { vivo = false; clearInterval(t); };
  }, []);
  // O registro mais recente de cada lixeira prevalece
  const porLixeira = new Map();
  for (const r of [...exemplo, ...doApp]) porLixeira.set(r.lixeira, r);
  const todos = [...exemplo.filter((r) => porLixeira.get(r.lixeira) === r), ...doApp.filter((r) => porLixeira.get(r.lixeira) === r)];
  return { todos, doApp };
}
