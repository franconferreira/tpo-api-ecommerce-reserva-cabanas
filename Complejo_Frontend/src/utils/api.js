export const API_URL = 'http://localhost:8080'

// Configuración que se le pasa a axios en los endpoints protegidos: agrega el token JWT.
// El token está en el store (state.auth.token): los thunks lo leen con getState() y lo pasan acá.
// Los endpoints públicos (catálogo, login, registro) se llaman sin esta configuración.
export const conToken = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`
  }
})
