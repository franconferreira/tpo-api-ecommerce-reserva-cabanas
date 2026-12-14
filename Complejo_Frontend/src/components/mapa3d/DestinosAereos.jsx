import React from 'react'
import textos from '../../i18n/textos'
import { DESTINOS } from '../../mapa3d/espaciosMapa'

// Vista aérea: un botón sobre cada lugar donde se puede aparecer (galpón, casa y cabañas).
// "proyectar" (del motor) pasa un punto del mapa 3D a una posición en la pantalla.
function DestinosAereos({ idioma, proyectar, onElegir }) {
  const t = textos[idioma].mapa

  return (
    <>
      <div className="mapa3d-aviso mapa3d-aviso-aerea">{t.aereaAyuda}</div>
      {DESTINOS.map((destino) => {
        const p = proyectar(destino.punto[0], 4, destino.punto[1])
        return p.visible && (
          <button
            key={destino.clave}
            type="button"
            className="mapa3d-destino"
            style={{ left: p.x, top: p.y }}
            onClick={() => onElegir(destino)}
          >
            {t[destino.clave]}
          </button>
        )
      })}
    </>
  )
}

export default DestinosAereos
