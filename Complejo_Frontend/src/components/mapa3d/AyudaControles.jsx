import React from 'react'
import textos from '../../i18n/textos'

// Recuadro fijo con las teclas del recorrido virtual
function AyudaControles({ idioma }) {
  const t = textos[idioma].mapa

  return (
    <div className="mapa3d-ayuda">
      <span className="mapa3d-titulo">{t.titulo}</span>
      <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> {t.ayudaCaminar}</span>
      <span><kbd>Shift</kbd> {t.ayudaCorrer}</span>
      <span>{t.ayudaMirar}</span>
      <span>{t.ayudaElegir}</span>
      <span><kbd>F</kbd> {t.ayudaAerea}</span>
      <span><kbd>M</kbd> {t.ayudaSonido}</span>
      <span><kbd>C</kbd> {t.ayudaTema}</span>
      <span><kbd>Esc</kbd> {t.ayudaEsc}</span>
    </div>
  )
}

export default AyudaControles
