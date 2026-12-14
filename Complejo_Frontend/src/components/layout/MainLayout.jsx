import React, { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchCarrito } from '../../Redux/carritoSlice'
import Navigation from './Navigation'
import Footer from './Footer'
import CarritoDrawer from '../carrito/CarritoDrawer'
import BuzonDrawer from '../reservas/BuzonDrawer'
import DetalleEspacioModal from '../detalle/DetalleEspacioModal'

// Estructura común de las pantallas internas: barra, contenido de la ruta (Outlet), footer y paneles laterales.
// Login y registro no usan este layout, por eso no muestran barra ni footer.
// En el recorrido 3D tampoco: el mapa ocupa toda la ventana (las opciones van en su menú de Escape).
function MainLayout({
  idioma,
  setIdioma,
  tema,
  onToggleTema,
  onLogout,
  isBuzonOpen,
  setIsBuzonOpen,
  espacioSeleccionado,
  onCerrarDetalle
}) {
  const rolUsuario = useSelector((state) => state.auth.rol)
  const isLogged = useSelector((state) => state.auth.isLogged)
  const carritoAbierto = useSelector((state) => state.carrito.abierto)
  const dispatch = useDispatch()

  // Los espacios del carrito se reservan por 10 minutos y el back saca los vencidos cada vez que se pide el carrito.
  // Por eso se lo vuelve a pedir al abrir el panel, para mostrarlo al día. (También se pide al iniciar sesión, en App,
  // y al entrar al checkout; agregar y eliminar ya devuelven el carrito actualizado.)
  useEffect(() => {
    if (isLogged && rolUsuario !== 'ROLE_ADMIN' && carritoAbierto) dispatch(fetchCarrito())
  }, [isLogged, rolUsuario, carritoAbierto, dispatch])

  const { pathname, state } = useLocation()
  const enMapa = pathname === '/mapa-3d'
  // Sin fundido de entrada al entrar al mapa y al volver de él: ahí la transición es la del póster del cartel
  // (al volver, TransicionPoster navega con state.desdeMapa)
  const conFundido = !enMapa && !(state && state.desdeMapa)

  return (
    <>
      {!enMapa && (
        <Navigation
          idioma={idioma}
          setIdioma={setIdioma}
          tema={tema}
          onToggleTema={onToggleTema}
          onLogout={onLogout}
          onAbrirBuzon={() => setIsBuzonOpen(true)}
        />
      )}

      {/* key: al cambiar de ruta React crea un div nuevo, y la animación CSS de entrada vuelve a correr */}
      <div key={pathname} className={conFundido ? 'pagina con-fundido' : 'pagina'}>
        <Outlet />
      </div>

      {!enMapa && <Footer idioma={idioma} />}

      {rolUsuario !== 'ROLE_ADMIN' && (
        <>
          <CarritoDrawer idioma={idioma} />
          <BuzonDrawer
            idioma={idioma}
            isOpen={isBuzonOpen}
            onClose={() => setIsBuzonOpen(false)}
          />
          {espacioSeleccionado && (
            <DetalleEspacioModal
              idioma={idioma}
              espacio={espacioSeleccionado}
              onClose={onCerrarDetalle}
            />
          )}
        </>
      )}
    </>
  )
}

export default MainLayout
