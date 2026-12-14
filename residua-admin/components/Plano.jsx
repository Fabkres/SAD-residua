'use client';
// Estado compartilhado entre as telas: dia selecionado e decisões aprovadas.
// Fica salvo no navegador (localStorage), porque estas telas ainda não têm back-end.
import { createContext, useContext, useEffect, useState } from 'react';
import { decisoes as decisoesIniciais } from '@/lib/dados';

const Ctx = createContext(null);
const CHAVE = 'residua-decisoes';

export function PlanoProvider({ children }) {
  const [dia, setDia] = useState(0);
  const [decisoes, setDecisoes] = useState(decisoesIniciais);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (salvo) setDecisoes(JSON.parse(salvo));
    } catch (e) { /* navegador sem armazenamento: segue com os dados iniciais */ }
  }, []);

  function aprovar(d) {
    const t = new Date();
    const local = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16); // hora local
    const nova = { data_hora: local, ...d };
    const lista = [nova, ...decisoes];
    setDecisoes(lista);
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) {}
  }

  function limpar() {
    setDecisoes(decisoesIniciais);
    try { localStorage.removeItem(CHAVE); } catch (e) {}
  }

  return <Ctx.Provider value={{ dia, setDia, decisoes, aprovar, limpar }}>{children}</Ctx.Provider>;
}

export const usePlano = () => useContext(Ctx);
