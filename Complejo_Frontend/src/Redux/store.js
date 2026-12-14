import { configureStore } from '@reduxjs/toolkit'
import { persistStore, persistReducer, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist'
import storage from 'redux-persist/es/storage' // guarda en el localStorage del navegador
import authReducer from './authSlice'
import preferenciasReducer from './preferenciasSlice'
import carritoReducer from './carritoSlice'
import reservasReducer from './reservasSlice'
import espaciosReducer from './espaciosSlice'
import adminReservasReducer from './adminReservasSlice'
import adminUsuariosReducer from './adminUsuariosSlice'

// Persistencia con redux-persist: persistReducer envuelve un reducer y guarda su estado en localStorage
// cada vez que cambia. Al recargar la página (F5), persistStore lo recupera y el store arranca con esos datos.
//
// Solo se persiste lo que tiene que sobrevivir a una recarga:
// - de la sesión, el token, el rol, el nombre y si está logueado (whitelist). Los avisos de error no.
// - las preferencias (idioma y tema), enteras.
// El carrito y las reservas no: viven en el back y se vuelven a pedir cuando hay sesión.
const authPersistido = persistReducer(
  { key: 'auth', storage, whitelist: ['token', 'rol', 'nombreUsuario', 'isLogged'] },
  authReducer
)
const preferenciasPersistidas = persistReducer({ key: 'preferencias', storage }, preferenciasReducer)

// Cada clave es el nombre con el que se lee el estado en los componentes: state.auth, state.carrito, etc.
export const store = configureStore({
  reducer: {
    auth: authPersistido,
    preferencias: preferenciasPersistidas,
    carrito: carritoReducer,
    reservas: reservasReducer,
    espacios: espaciosReducer,
    adminReservas: adminReservasReducer,
    adminUsuarios: adminUsuariosReducer
  },
  // Redux Toolkit avisa si una acción lleva datos que no se pueden guardar como texto (funciones, por ejemplo).
  // Las acciones internas de redux-persist llevan funciones, así que se le dice que no las controle.
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER]
      }
    })
})

export const persistor = persistStore(store)
