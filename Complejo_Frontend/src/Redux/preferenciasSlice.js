import { createSlice } from '@reduxjs/toolkit'

// Preferencias de la interfaz: idioma y modo claro u oscuro.
// Están en el store para que redux-persist las guarde y se mantengan al recargar la página.
const preferenciasSlice = createSlice({
  name: 'preferencias',
  initialState: {
    idioma: 'es',
    tema: 'claro' // 'claro' (Vitral del Alba) u 'oscuro' (Luz de Luna)
  },
  reducers: {
    cambiarIdioma: (state, action) => {
      state.idioma = action.payload
    },
    alternarTema: (state) => {
      state.tema = state.tema === 'claro' ? 'oscuro' : 'claro'
    }
  }
})

export const { cambiarIdioma, alternarTema } = preferenciasSlice.actions

export default preferenciasSlice.reducer
