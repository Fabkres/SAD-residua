'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITENS = [
  { href: '/', rotulo: 'Planejamento da coleta', icone: <path d="M4 12l5 5L20 6" /> },
  { href: '/dashboard', rotulo: 'Dashboard', icone: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></> },
  { href: '/previsao', rotulo: 'Previsão de demanda', icone: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="M8 15l4-5 3 3 4-6" /></> },
  { href: '/rotas', rotulo: 'Rotas do dia', icone: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h8.5a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7H16" /></> },
  { href: '/relatos', rotulo: 'Monitoramento de campo', icone: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></> },
  { href: '/modelo', rotulo: 'Desempenho preditivo', icone: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /></> },
  { href: '/dados', rotulo: 'Importação de dados', icone: <><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></> },
  { href: '/decisoes', rotulo: 'Registro de decisões', icone: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
];

export default function Menu() {
  const atual = usePathname();
  return (
    <aside className="menu">
      <div className="marca">
        <div className="logo" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#DCEFE7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="5" cy="18" r="2.5" /><circle cx="19" cy="6" r="2.5" /><path d="M7.5 18H14a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h6.5" /></svg>
        </div>
        <div>
          <div className="marca-nome">residua</div>
          <div className="marca-sub">Administrador</div>
        </div>
      </div>
      <nav aria-label="Telas do administrador">
        {ITENS.map((i) => (
          <Link key={i.href} href={i.href} className={'menu-item' + (atual === i.href ? ' ativo' : '')}
            aria-current={atual === i.href ? 'page' : undefined}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{i.icone}</svg>
            {i.rotulo}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
