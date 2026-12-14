import React, { useState, useEffect } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import MainLayout from './components/layout/MainLayout'
import LoginView from './views/LoginView'
import RegisterView from './views/RegisterView'
import CatalogoView from './views/CatalogoView'
import DetalleEspacioView from './views/DetalleEspacioView'
import CheckoutView from './views/CheckoutView'
import MisReservasView from './views/MisReservasView'
import AdminEspaciosView from './views/AdminEspaciosView'
import AdminReservasView from './views/AdminReservasView'
import AdminUsuariosView from './views/AdminUsuariosView'
import Mapa3DView from './views/Mapa3DView'
import { fetchPerfil, logout } from './Redux/authSlice'
import { cambiarIdioma, alternarTema } from './Redux/preferenciasSlice'
import { fetchCarrito, vaciarCarrito } from './Redux/carritoSlice'
import { fetchMisReservas, limpiarReservas } from './Redux/reservasSlice'
import PantallaMensaje from './components/ui/PantallaMensaje'
import textos from './i18n/textos'

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const { token, isLogged, rol: rolUsuario, cuentaDesactivada } = useSelector((state) => state.auth)

  // Idioma y tema: están en el store (preferenciasSlice) para que redux-persist los guarde al recargar.
  // A los hijos se les sigue pasando setIdioma por props, que ahora despacha la acción.
  const { idioma, tema } = useSelector((state) => state.preferencias)
  const setIdioma = (valor) => dispatch(cambiarIdioma(valor))

  // Estados de interfaz: quedan locales porque solo los maneja App y no hace falta recordarlos
  const [espacioSeleccionado, setEspacioSeleccionado] = useState(null)
  const [isBuzonOpen, setIsBuzonOpen] = useState(false)
  // Pantalla de paso "Bienvenido" / "Hasta pronto": { texto, accion }. La acción (cambiar de pantalla, cerrar la
  // sesión) se hace cuando el mensaje ya tapa todo. Se guarda con setMensaje((actual) => actual || ...) para que,
  // si el efecto que la pide se repite mientras se ve, no se arme otra.
  const [mensaje, setMensaje] = useState(null)

  // Tiempos de la pantalla de paso (iguales a la animación .pantalla-mensaje de index.css):
  // a los 550 ms ya tapa todo y se hace la acción; a los 2200 ms terminó de desvanecerse y se quita.
  useEffect(() => {
    if (!mensaje) return
    const tapada = setTimeout(() => {
      mensaje.accion()
      window.scrollTo(0, 0)
    }, 550)
    const terminada = setTimeout(() => setMensaje(null), 2200)
    return () => {
      clearTimeout(tapada)
      clearTimeout(terminada)
    }
  }, [mensaje])

  // Redirección de rutas según rol y autenticación usando useNavigate y useLocation (visto en Clase 10)
  useEffect(() => {
    if (rolUsuario === 'ROLE_ADMIN') {
      // El administrador no debe ver el catálogo ni pantallas de cliente/auth
      if (location.pathname === '/login' || location.pathname === '/register') {
        // recién inicia sesión: pantalla de "Bienvenido" antes de entrar al panel
        setMensaje((actual) => actual || { texto: textos[idioma].comun.bienvenida, accion: () => navigate('/admin/espacios') })
      } else if (
        location.pathname === '/' ||
        location.pathname === '/catalogo' ||
        location.pathname === '/detalle' ||
        location.pathname === '/checkout' ||
        location.pathname === '/mis-reservas'
      ) {
        navigate('/admin/espacios')
      }
    } else if (isLogged) {
      // Usuario normal logueado
      if (location.pathname === '/login' || location.pathname === '/register') {
        // recién inicia sesión: pantalla de "Bienvenido" antes de entrar al catálogo
        setMensaje((actual) => actual || { texto: textos[idioma].comun.bienvenida, accion: () => navigate('/catalogo') })
      } else if (
        location.pathname === '/admin/espacios' ||
        location.pathname === '/admin/reservas' ||
        location.pathname === '/admin/usuarios'
      ) {
        navigate('/catalogo')
      }
    } else {
      // Usuario no logueado (visitante)
      // Si intenta acceder a rutas privadas (admin, checkout o mis-reservas), enviarlo al login
      if (
        location.pathname === '/admin/espacios' ||
        location.pathname === '/admin/reservas' ||
        location.pathname === '/admin/usuarios' ||
        location.pathname === '/checkout' ||
        location.pathname === '/mis-reservas'
      ) {
        navigate('/login')
      }
    }
  }, [isLogged, rolUsuario, location.pathname, navigate, idioma])

  // Trae el perfil cuando aparece el token: al iniciar sesión o al recargar la página con la sesión guardada.
  // No hace falta pedirlo en cada cambio de pantalla: si el admin desactiva la cuenta, el próximo pedido con token
  // falla con 401 y authSlice cierra la sesión (ver su addMatcher).
  useEffect(() => {
    if (token) {
      dispatch(fetchPerfil())
    }
  }, [token, dispatch])

  // Carga inicial del carrito y buzón cuando inicia sesión un cliente
  useEffect(() => {
    if (token && rolUsuario && rolUsuario !== 'ROLE_ADMIN') {
      dispatch(fetchCarrito())
      dispatch(fetchMisReservas())
    }
  }, [token, rolUsuario, dispatch])

  // Si el back avisó que la cuenta fue desactivada (authSlice ya borró la sesión), se limpian el carrito
  // y las reservas y se vuelve al login. También pasa si falla el login de una cuenta desactivada: ahí ya se
  // está en el login y no cambia nada.
  useEffect(() => {
    if (cuentaDesactivada) {
      dispatch(vaciarCarrito())
      dispatch(limpiarReservas())
      setIsBuzonOpen(false)
      navigate('/login')
    }
  }, [cuentaDesactivada, dispatch, navigate])

  // Cerrar sesión: pantalla de "Hasta pronto" y, ya tapado todo, se limpia la sesión y se va al login
  const handleLogout = () => {
    const cerrarSesion = () => {
      dispatch(logout()) // redux-persist guarda la sesión vacía
      dispatch(vaciarCarrito())
      dispatch(limpiarReservas())
      setIsBuzonOpen(false)
      navigate('/login')
    }
    setMensaje((actual) => actual || { texto: textos[idioma].comun.despedida, accion: cerrarSesion })
  }

  const handleToggleTema = () => {
    dispatch(alternarTema())
  }

  const handleAbrirDetalle = (espacio) => {
    setEspacioSeleccionado(espacio)
  }

  const handleCerrarDetalle = () => {
    setEspacioSeleccionado(null)
  }

  return (
    <div className={`app tema-${tema}`}>
    <Routes>
      <Route path="/login" element={<LoginView idioma={idioma} setIdioma={setIdioma} tema={tema} onToggleTema={handleToggleTema} />} />
      <Route path="/register" element={<RegisterView idioma={idioma} setIdioma={setIdioma} tema={tema} onToggleTema={handleToggleTema} />} />

      <Route
        element={
          <MainLayout
            idioma={idioma}
            setIdioma={setIdioma}
            tema={tema}
            onToggleTema={handleToggleTema}
            onLogout={handleLogout}
            isBuzonOpen={isBuzonOpen}
            setIsBuzonOpen={setIsBuzonOpen}
            espacioSeleccionado={espacioSeleccionado}
            onCerrarDetalle={handleCerrarDetalle}
          />
        }
      >
        <Route path="/" element={<CatalogoView idioma={idioma} onAbrirDetalle={handleAbrirDetalle} />} />
        <Route path="/catalogo" element={<CatalogoView idioma={idioma} onAbrirDetalle={handleAbrirDetalle} />} />
        <Route
          path="/mapa-3d"
          element={
            <Mapa3DView
              idioma={idioma}
              setIdioma={setIdioma}
              tema={tema}
              onToggleTema={handleToggleTema}
              onLogout={handleLogout}
              onAbrirDetalle={handleAbrirDetalle}
              detalleAbierto={espacioSeleccionado !== null}
            />
          }
        />
        <Route
          path="/detalle"
          element={
            <DetalleEspacioView
              idioma={idioma}
              espacio={espacioSeleccionado}
              onClose={handleCerrarDetalle}
            />
          }
        />
        <Route path="/checkout" element={<CheckoutView idioma={idioma} />} />
        <Route path="/mis-reservas" element={<MisReservasView idioma={idioma} />} />
        <Route path="/admin/espacios" element={<AdminEspaciosView idioma={idioma} />} />
        <Route path="/admin/reservas" element={<AdminReservasView idioma={idioma} />} />
        <Route path="/admin/usuarios" element={<AdminUsuariosView idioma={idioma} />} />
      </Route>
    </Routes>
      {mensaje && <PantallaMensaje texto={mensaje.texto} />}
    </div>
  )
}

export default App
