// Fotos de lixeiras do Unsplash (Licença Unsplash: uso gratuito, inclusive comercial, sem exigir crédito).
// São carregadas da internet; sem conexão, a tela mostra um quadro neutro no lugar.
const url = (id, w = 640) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;

export const FOTOS = {
  cheia: [
    { id: 'photo-1605600659908-0ef719419d41', autor: 'the blowup', pagina: 'https://unsplash.com/photos/t06aN6vewaQ' },
    { id: 'photo-1763100351709-77023f1db28d', autor: 'Yimeng Zhao', pagina: 'https://unsplash.com/photos/0n2Yv4QTtvg' },
    { id: 'photo-1776018276863-8a8111bbd4a4', autor: 'Charles Puaud', pagina: 'https://unsplash.com/photos/MyyOP3EwJig' },
    { id: 'photo-1718104717552-7addaf35fe4b', autor: 'Samuel Regan-Asante', pagina: 'https://unsplash.com/photos/WrCFJbQeGd4' },
    { id: 'photo-1621408422423-4392b2711f69', autor: 'Claudio Schwarz', pagina: 'https://unsplash.com/photos/L2r8mBo-Sns' },
  ],
  vazia: [
    { id: 'photo-1718698721496-5827a521fb80', autor: 'Kiran Brahma', pagina: 'https://unsplash.com/photos/1yO5dfAGzkI' },
    { id: 'photo-1662605740284-70be1debb7ed', autor: 'Chris Lynch', pagina: 'https://unsplash.com/photos/HrQzQuqBWGI' },
    { id: 'photo-1532996122724-e3c354a0b15b', autor: 'Pawel Czerwinski', pagina: 'https://unsplash.com/photos/RkIsyD_AVvc' },
    { id: 'photo-1730303907737-fb795cd351b4', autor: 'Brandon Griggs', pagina: 'https://unsplash.com/photos/khAgMiA7duA' },
  ],
};

/** Escolhe sempre a mesma foto para o mesmo registro. */
export function fotoDe(status, chave, w) {
  const lista = FOTOS[status] || FOTOS.vazia;
  let h = 0;
  for (const c of String(chave)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const f = lista[h % lista.length];
  return { ...f, src: url(f.id, w) };
}

export const capa = url('photo-1621408422423-4392b2711f69', 1200);
