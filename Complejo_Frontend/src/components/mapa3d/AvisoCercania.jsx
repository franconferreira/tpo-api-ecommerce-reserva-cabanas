import React from 'react'
import textos from '../../i18n/textos'
import { nombreCorto } from '../../mapa3d/espaciosMapa'

// Cartel de abajo cuando la persona está frente a una construcción: nombre, precio y el botón (o la tecla E)
// para ver el detalle. Frente al cartel de la entrada, el botón vuelve a la página.
function AvisoCercania({ idioma, cerca, espacio, onElegir }) {
  const t = textos[idioma].mapa
  const esCartel = cerca.tipo === 'cartel'

  let titulo = cerca.nombre
  if (esCartel) titulo = t.volverPagina
  else if (espacio) titulo = nombreCorto(espacio.nombre, idioma)

  return (
    <div className="mapa3d-aviso">
      <strong>{titulo}</strong>
      {espacio && (
        <span>{t.desde} USD ${espacio.precioBase} {t.porNoche}</span>
      )}
      <button type="button" className="mapa3d-boton" onClick={onElegir}>
        <kbd>E</kbd> {esCartel ? '' : t.verDetalle}
      </button>
    </div>
  )
}

export default AvisoCercania
