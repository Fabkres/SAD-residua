// Permite "Adicionar à tela inicial" no tablet: abre direto o app do motorista, em tela cheia.
export default function manifest() {
  return {
    name: 'residua · Motorista',
    short_name: 'residua',
    start_url: '/',
    display: 'fullscreen',
    orientation: 'any',
    background_color: '#F4F6F3',
    theme_color: '#0E3B2E',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
