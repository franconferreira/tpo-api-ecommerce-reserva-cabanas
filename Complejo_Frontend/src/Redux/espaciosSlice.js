import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from 'axios'
import { API_URL, conToken } from '../utils/api'

const URL = `${API_URL}/api/espacios`
const URL_ADMIN = `${API_URL}/api/admin/espacios`

// Un solo slice para los espacios: el catálogo, el recorrido virtual y el panel del admin leen la misma lista
// (state.espacios.items). Así, si el admin cambia un precio, todas las pantallas ven el mismo dato.
//
// En el back sí hay dos rutas, por seguridad: la pública devuelve solo los espacios activos y no pide token;
// la del admin devuelve también los que están en mantenimiento y pide el token de un administrador.
// Por eso el mismo thunk recibe "esAdmin" y elige a cuál pedirle.
export const fetchEspacios = createAsyncThunk('espacios/fetchEspacios', async (esAdmin, { getState }) => {
  if (esAdmin) {
    const { data } = await axios.get(URL_ADMIN, conToken(getState().auth.token))
    return data
  }
  const { data } = await axios.get(URL)
  return data
})

export const fetchFechasOcupadas = createAsyncThunk('espacios/fetchFechasOcupadas', async (espacioId) => {
  const { data } = await axios.get(`${URL}/${espacioId}/fechas-ocupadas`)
  return data
})

// ----- Acciones del administrador (piden token) -----

export const crearEspacio = createAsyncThunk('espacios/crearEspacio', async (nuevoEspacio, { getState }) => {
  const { data } = await axios.post(URL_ADMIN, nuevoEspacio, conToken(getState().auth.token))
  return data
})

// Sube una imagen elegida desde la computadora; el back la guarda y devuelve su URL.
// No es un thunk, así que el token se lo pasa el componente (lo lee del store con useSelector).
export async function subirImagen(archivo, token) {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  const { data } = await axios.post(`${API_URL}/api/admin/imagenes`, formulario, conToken(token))
  return data.url
}

export const actualizarEspacio = createAsyncThunk('espacios/actualizarEspacio', async (espacioEditado, { getState }) => {
  const { id, nombre, precioBase, tipo, descripcion, imagenes } = espacioEditado
  const { data } = await axios.put(`${URL_ADMIN}/${id}`, { nombre, precioBase, tipo, descripcion, imagenes }, conToken(getState().auth.token))
  return data
})

// Activo → se da de baja (DELETE). En mantenimiento → se restaura (PATCH).
export const cambiarEstadoEspacio = createAsyncThunk('espacios/cambiarEstadoEspacio', async (espacio, { getState }) => {
  if (espacio.activo) {
    await axios.delete(`${URL_ADMIN}/${espacio.id}`, conToken(getState().auth.token))
  } else {
    await axios.patch(`${URL_ADMIN}/${espacio.id}/restaurar`, null, conToken(getState().auth.token))
  }
  return { id: espacio.id, nombre: espacio.nombre, activo: !espacio.activo }
})

const espaciosSlice = createSlice({
  name: 'espacios',
  initialState: {
    items: [],
    loading: false,
    error: null, // falló la carga de la lista (lo muestra el catálogo)
    fechasOcupadas: [],
    // Mensajes del panel del admin
    errorAdmin: null, // 'crear' | 'precio' | 'estado'
    exito: null, // último cambio que salió bien, para mostrar el mensaje
    guardadoId: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEspacios.pending, (state) => {
        state.loading = true
        state.error = null
        // Al entrar a una pantalla se borran los mensajes de la visita anterior
        state.errorAdmin = null
        state.exito = null
        state.guardadoId = null
      })
      .addCase(fetchEspacios.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchEspacios.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchFechasOcupadas.pending, (state) => {
        state.fechasOcupadas = []
      })
      .addCase(fetchFechasOcupadas.fulfilled, (state, action) => {
        state.fechasOcupadas = action.payload
      })
      .addCase(crearEspacio.pending, (state) => {
        state.errorAdmin = null
      })
      .addCase(crearEspacio.fulfilled, (state, action) => {
        state.items = [...state.items, action.payload]
      })
      .addCase(crearEspacio.rejected, (state) => {
        state.errorAdmin = 'crear'
      })
      .addCase(actualizarEspacio.pending, (state) => {
        state.errorAdmin = null
        state.guardadoId = null
      })
      .addCase(actualizarEspacio.fulfilled, (state, action) => {
        const index = state.items.findIndex((espacio) => espacio.id === action.payload.id)
        if (index !== -1) {
          state.items[index] = action.payload
        }
        state.guardadoId = action.payload.id
        state.exito = { tipo: 'precio', nombre: action.payload.nombre, precioBase: action.payload.precioBase }
      })
      .addCase(actualizarEspacio.rejected, (state) => {
        state.errorAdmin = 'precio'
      })
      .addCase(cambiarEstadoEspacio.pending, (state) => {
        state.errorAdmin = null
      })
      .addCase(cambiarEstadoEspacio.fulfilled, (state, action) => {
        const index = state.items.findIndex((espacio) => espacio.id === action.payload.id)
        if (index !== -1) {
          state.items[index].activo = action.payload.activo
        }
        state.exito = { tipo: 'estado', nombre: action.payload.nombre, activo: action.payload.activo }
      })
      .addCase(cambiarEstadoEspacio.rejected, (state) => {
        state.errorAdmin = 'estado'
      })
  }
})

export default espaciosSlice.reducer
