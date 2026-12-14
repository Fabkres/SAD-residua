import Menu from '@/components/Menu';

export const metadata = { title: 'residua' };

export default function AdminLayout({ children }) {
  return (
    <div className="estrutura">
      <Menu />
      <main className="conteudo">{children}</main>
    </div>
  );
}
