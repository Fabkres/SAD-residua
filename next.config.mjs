// O coletor não guarda dados: repassa /api/... para o painel do gestor (residua-admin).
// Por padrão o painel roda no mesmo computador, em http://localhost:3000.
// Se ele estiver em outra máquina, rode com:  PAINEL_URL=http://IP-DO-PAINEL:3000 npm run tablet
const PAINEL_URL = process.env.PAINEL_URL || 'http://localhost:3000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  async rewrites() {
    return [{ source: '/api/:caminho*', destination: `${PAINEL_URL}/api/:caminho*` }];
  },
};
export default nextConfig;
