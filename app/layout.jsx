import './globals.css';

export const metadata = {
  title: 'residua · Coletor',
  description: 'App do coletor: rota do caminhão e registro das lixeiras',
  appleWebApp: { capable: true, title: 'residua', statusBarStyle: 'black-translucent' },
};

export const viewport = { themeColor: '#0E3B2E', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet" />
        <link rel="apple-touch-icon" href="/icone-192.png" />
      </head>
      <body>{children}</body>
    </html>
  );
}
