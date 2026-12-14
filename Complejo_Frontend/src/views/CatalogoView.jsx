import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import EspacioList from '../components/catalogo/EspacioList'
import { MarcoVentana, Divisor, Voluta, TituloSeccion, LatigosFondo } from '../components/ornamentos/Ornamentos'
import textos from '../i18n/textos'
import './CatalogoView.css'

function CatalogoView({ idioma, onAbrirDetalle }) {
  const t = textos[idioma].catalogo

  // Referencia a la sección de las tarjetas (useRef en vez de buscarla en el DOM con getElementById)
  const espaciosRef = useRef(null)

  // "Ver espacios" baja hasta las tarjetas con un desplazamiento suave (acelera y frena) en vez de saltar
  const irAEspacios = (e) => {
    e.preventDefault()
    espaciosRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="catalogo-wrapper">
      <section className="catalogo-hero">
        <LatigosFondo />
        <MarcoVentana />
        <div className="catalogo-hero-texto">
          <span className="catalogo-overline">{t.overline}</span>
          <h1 className="catalogo-title">{t.titulo}</h1>
          <Divisor />
          <p className="catalogo-subtitle">{t.subtitulo}</p>
          <div className="catalogo-acciones">
            <a href="#espacios" className="boton-tema" onClick={irAEspacios}>
              <Voluta />
              {t.verEspacios}
              <Voluta derecha />
            </a>
            <Link to="/mapa-3d" className="catalogo-link-sec">
              {t.recorrido}
            </Link>
          </div>
        </div>
      </section>

      <TituloSeccion titulo={t.seccion} />

      <div id="espacios" ref={espaciosRef}>
        <EspacioList idioma={idioma} onAbrirDetalle={onAbrirDetalle} />
      </div>
    </div>
  )
}

export default CatalogoView
