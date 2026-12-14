'use client';
import { useState } from 'react';

/** Imagem com reserva: se a foto não carregar (sem internet), mostra um quadro neutro. */
export default function Foto({ src, alt, className = '' }) {
  const [erro, setErro] = useState(false);
  if (erro) return <div className={'foto-img sem ' + className}>imagem indisponível</div>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={'foto-img ' + className} src={src} alt={alt} loading="lazy" onError={() => setErro(true)} />;
}
