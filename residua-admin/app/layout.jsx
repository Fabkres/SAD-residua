import './globals.css';
import { PlanoProvider } from '@/components/Plano';

export const metadata = {
  title: 'residua',
  description: 'Sistema de apoio à decisão para coleta de resíduos',
};

export const viewport = { themeColor: '#0E3B2E' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <PlanoProvider>{children}</PlanoProvider>
      </body>
    </html>
  );
}
