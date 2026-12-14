import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from 'axios'
import { API_URL, conToken } from '../utils/api'

// La sesión (token, rol, nombre e isLogged) la guarda redux-persist (ver store.js): al recargar la página
// el slice vuelve con esos valores, así que acá no hace falta tocar localStorage.
export const login = createAsyncThunk('auth/login', async (datos) => {
  const { data } = await axios.post(`${API_URL}/api/auth/login`, datos)
  return data
})

export const register = createAsyncThunk('auth/register', async (datos) => {
  const { data } = await axios.post(`${API_URL}/api/auth/register`, datos)
  return data
})

// Se pide al iniciar sesión y al recargar la página (cuando aparece el token): trae el nombre y confirma que el
// token guardado sigue sirviendo. El segundo parámetro del thunk trae getState, para leer el token del store.
export const fetchPerfil = createAsyncThunk('auth/fetchPerfil', async (_, { getState }) => {
  const { data } = await axios.get(`${API_URL}/api/usuarios/me`, conToken(getState().auth.token))
  return data
})

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: '',
    rol: '',
    nombreUsuario: '',
    isLogged: false,
    cuentaDesactivada: false,
    errorLogin: false,
    errorRegistro: false
  },
  reducers: {
    // Reducers síncronos: no le pegan al back, solo cambian el estado
    logout: (state) => {
      state.token = ''
      state.rol = ''
      state.nombreUsuario = ''
      state.isLogged = false
      state.cuentaDesactivada = false
    },
    limpiarAvisos: (state) => {
      state.cuentaDesactivada = false
      state.errorLogin = false
      state.errorRegistro = false
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.errorLogin = false
        state.cuentaDesactivada = false
      })
      .addCase(login.fulfilled, (state, action) => {
        state.token = action.payload.token
        state.rol = action.payload.rol
        state.isLogged = true
      })
      .addCase(login.rejected, (state, action) => {
        // El back responde 403 si la cuenta está desactivada y 401 si las credenciales son incorrectas
        if (action.error.message.includes('403')) {
          state.cuentaDesactivada = true
        } else {
          state.errorLogin = true
        }
      })
      .addCase(register.pending, (state) => {
        state.errorRegistro = false
      })
      .addCase(register.fulfilled, (state, action) => {
        state.token = action.payload.token
        state.rol = action.payload.rol
        state.isLogged = true
      })
      .addCase(register.rejected, (state) => {
        state.errorRegistro = true
      })
      .addCase(fetchPerfil.fulfilled, (state, action) => {
        state.rol = action.payload.rol
        state.nombreUsuario = `${action.payload.nombre} ${action.payload.apellido}`
        state.isLogged = true
      })
      .addCase(fetchPerfil.rejected, (state, action) => {
        // El back rechazó el token guardado (por ejemplo, venció: dura 24 horas): se cierra la sesión, y
        // redux-persist guarda la sesión vacía. Si el back no respondió (está apagado) no se toca nada.
        // (El 401 de cuenta desactivada lo maneja el addMatcher de abajo.)
        if (action.error.message.includes('status code') && !action.error.message.includes('401')) {
          state.token = ''
          state.rol = ''
          state.nombreUsuario = ''
          state.isLogged = false
        }
      })
      // addMatcher es como addCase, pero en vez de una acción recibe una condición: se aplica a todas las
      // acciones que la cumplan. Acá: cualquier thunk con token (carrito, reservas, admin...) que falle con 401.
      // El back responde 401 solo cuando el admin desactivó la cuenta (JwtAuthFilter), así que se cierra la sesión
      // y App vuelve al login. Se excluyen login y registro, donde 401 quiere decir datos incorrectos.
      .addMatcher(
        (action) =>
          action.type.endsWith('/rejected') &&
          action.type !== login.rejected.type &&
          action.type !== register.rejected.type &&
          action.error.message.includes('401'),
        (state) => {
          state.token = ''
          state.rol = ''
          state.nombreUsuario = ''
          state.isLogged = false
          state.cuentaDesactivada = true
        }
      )
  }
})

export const { logout, limpiarAvisos } = authSlice.actions

export default authSlice.reducer
