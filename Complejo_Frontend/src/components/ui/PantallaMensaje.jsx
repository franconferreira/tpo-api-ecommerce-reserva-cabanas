import React from 'react'

// Pantalla de paso con un mensaje ("Bienvenido", "Hasta pronto"). La muestra App mientras su estado "mensaje" tenga
// algo: aparece con un fundido (animación CSS), tapa el cambio de pantalla y se desvanece mostrando la pantalla nueva.
// Arriba y abajo lleva el mismo rinceau del sprite de ornamentos del sitio.
function PantallaMensaje({ texto }) {
  return (
    <div className="pantalla-mensaje" role="status">
      <svg className="pm-rinceau" viewBox="0 0 400 40" aria-hidden="true">
        <use href="/ornamentos.svg#divisor" />
      </svg>
      <h1>{texto}</h1>
      <svg className="pm-rinceau pm-rinceau-abajo" viewBox="0 0 400 40" aria-hidden="true">
        <use href="/ornamentos.svg#divisor" />
      </svg>
    </div>
  )
}

export default PantallaMensaje
