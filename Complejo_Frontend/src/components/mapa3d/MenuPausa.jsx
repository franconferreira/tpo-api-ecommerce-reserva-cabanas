import React from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { BotonTema } from '../ornamentos/Ornamentos'
import { fundirYNavegar } from '../../utils/fundido'
import textos from '../../i18n/textos'

// Menú de Escape: en el recorrido no se muestran la barra ni el pie, así que acá están sus opciones
// (navegar, sesión, sonido, carrito, tema e idioma)
function MenuPausa({ idioma, setIdioma, tema, onToggleTema, onLogout, silencio, onSeguir, onCambiarSonido, onAbrirCarrito }) {
  const t = textos[idioma].mapa
  const tNav = textos[idioma].nav
  const navigate = useNavigate()
  const isLogged = useSelector((state) => state.auth.isLogged)
  const cantidadCarrito = useSelector((state) => state.carrito.data.items.length)

  return (
    <div className="mapa3d-menu" role="dialog" aria-label={t.pausa}>
      <h3>{t.pausa}</h3>
      <button type="button" className="mapa3d-boton" onClick={onSeguir}>{t.seguir}</button>
      <button type="button" onClick={() => fundirYNavegar(navigate, '/catalogo')}>{tNav.explorar}</button>
      {isLogged ? (
        <>
          <button type="button" onClick={() => fundirYNavegar(navigate, '/mis-reservas')}>{tNav.misReservas}</button>
          <button type="button" onClick={onLogout}>{tNav.cerrarSesion}</button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => fundirYNavegar(navigate, '/login')}>{tNav.iniciarSesion}</button>
          <button type="button" onClick={() => fundirYNavegar(navigate, '/register')}>{tNav.registrarse}</button>
        </>
      )}
      <button type="button" onClick={onCambiarSonido}>{silencio ? t.sonidoNo : t.sonidoSi}</button>
      {/* los mismos botones de carrito, tema e idioma que tiene la barra del sitio */}
      <div className="mapa3d-menu-fila">
        {isLogged && (
          <button type="button" className="nav-icon-btn nav-btn-cart" onClick={onAbrirCarrito} title={tNav.carrito} aria-label={tNav.carrito}>
            <svg className="nav-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            {cantidadCarrito > 0 && <span className="nav-icon-badge">{cantidadCarrito}</span>}
          </button>
        )}
        <BotonTema tema={tema} onToggle={onToggleTema} idioma={idioma} />
        <button type="button" className="nav-btn-lang" onClick={() => setIdioma(idioma === 'es' ? 'en' : 'es')}>{tNav.idioma}</button>
      </div>
    </div>
  )
}

export default MenuPausa
