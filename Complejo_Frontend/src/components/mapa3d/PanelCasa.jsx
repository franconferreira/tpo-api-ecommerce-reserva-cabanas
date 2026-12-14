import React from 'react'
import textos from '../../i18n/textos'
import { nombreCorto } from '../../mapa3d/espaciosMapa'

// La casa principal tiene varios espacios (habitaciones y salón): al elegirla se muestra esta lista
function PanelCasa({ idioma, espacios, onAbrirDetalle, onCerrar }) {
  const t = textos[idioma].mapa

  return (
    <div className="mapa3d-panel">
      <h3>{t.habitaciones}</h3>
      {espacios.length === 0 && <p>{t.sinDatos}</p>}
      <ul>
        {espacios.map((espacio) => (
          <li key={espacio.id}>
            <button type="button" onClick={() => onAbrirDetalle(espacio)}>
              <span>{nombreCorto(espacio.nombre, idioma).replace('Casa Principal - ', '')}</span>
              {espacio.precioBase > 0 && <span className="mapa3d-precio">USD ${espacio.precioBase}</span>}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="mapa3d-boton" onClick={onCerrar}>{t.cerrar}</button>
    </div>
  )
}

export default PanelCasa
