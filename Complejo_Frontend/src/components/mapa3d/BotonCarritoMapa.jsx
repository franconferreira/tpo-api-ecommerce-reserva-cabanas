import React from 'react'
import textos from '../../i18n/textos'

// En el recorrido, agregar al carrito no abre el panel: aparece este ícono con un punto de aviso
function BotonCarritoMapa({ idioma, onAbrir }) {
  const t = textos[idioma].nav

  return (
    <button type="button" className="mapa3d-carrito" onClick={onAbrir} aria-label={t.carrito}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4h2l2.4 10.2a1.5 1.5 0 0 0 1.5 1.1h7.6a1.5 1.5 0 0 0 1.5-1.1L20 8H6.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="9.5" cy="19.5" r="1.4" fill="currentColor" />
        <circle cx="16.5" cy="19.5" r="1.4" fill="currentColor" />
      </svg>
      <span className="mapa3d-carrito-punto" />
    </button>
  )
}

export default BotonCarritoMapa
