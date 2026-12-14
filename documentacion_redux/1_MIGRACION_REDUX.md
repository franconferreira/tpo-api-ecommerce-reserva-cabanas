# Migración del frontend a Redux Toolkit y axios

> Commit `da623f9` — *"feat: migrar el frontend a Redux Toolkit y axios"*.
> Sigue el modelo de las dos clases donde la profesora pasó todo lo hecho hasta ese momento a Redux:
> `createAsyncThunk` + `extraReducers`, `useSelector` / `useDispatch` y axios en lugar de fetch.

---

## 1. Qué cambió, en resumen

### Antes

- **El estado vivía en `App.jsx`**, con muchos `useState`: `token`, `isLogged`, `rolUsuario`, `nombreUsuario`, `cuentaDesactivada`, `isCartOpen`, `carritoData`, `mensajesBuzon`, `ocultasIds`, etc.
- **Ese estado bajaba por props.** A veces pasaba por 3 o 4 niveles solo para llegar a un componente. Por ejemplo, la cantidad del carrito iba `App → MainLayout → Navigation → NavCliente`.
- **Cada componente hacía sus llamadas al back** con `fetch`, a través de la función `apiFetch` de `utils/api.js`, y encadenaba `.then((res) => res.json())`.

### Ahora

- **Hay un store global de Redux Toolkit** en `src/Redux/store.js`. Está dividido en 7 *slices* (porciones del estado):

  | Slice | Se lee como | Para qué |
  |---|---|---|
  | `authSlice` | `state.auth` | sesión: token, rol, nombre, si está logueado y avisos de error |
  | `preferenciasSlice` | `state.preferencias` | idioma y modo claro u oscuro |
  | `carritoSlice` | `state.carrito` | carrito, si el panel está abierto, errores y resultado del checkout |
  | `reservasSlice` | `state.reservas` | mis reservas, notificaciones del buzón y reservas ocultas |
  | `espaciosSlice` | `state.espacios` | los espacios (catálogo, recorrido y panel del admin) y fechas ocupadas |
  | `adminReservasSlice` | `state.adminReservas` | reservas del panel de administración |
  | `adminUsuariosSlice` | `state.adminUsuarios` | usuarios del panel de administración |

- **Los componentes leen el estado global con `useSelector`** y piden cambios con `useDispatch`. Ya no lo reciben por props.
- **Las llamadas al back se hacen con axios dentro de los *thunks*** (`createAsyncThunk`). `utils/api.js` quedó solo con dos cosas:
  - `API_URL`: la dirección del back, `http://localhost:8080`.
  - `conToken()`: la configuración de axios que agrega el token JWT en el encabezado `Authorization`.
- **Lo que es de un solo componente quedó como estado local** (`useState`). Por ejemplo, los campos de un formulario, el precio que se está editando en una fila del admin o el motivo de una cancelación.
- **Cambios de paso:** el registro ya no envía el campo `rol` (lo decide el back).

---

## 2. Cómo funciona

1. **`main.jsx`** envuelve toda la app con `<Provider store={store}>`. Así cualquier componente, a cualquier profundidad, puede usar el store.
2. **`store.js`** junta los reducers de los 7 slices con `configureStore` (y persiste `auth` y `preferencias` con redux-persist, ver sección 7). Cada clave es el nombre con que se lee el estado: `state.auth`, `state.carrito`, etc.
3. **Cada slice** (`createSlice`) tiene cuatro partes:
   - **`initialState`**: cómo arranca esa porción del estado.
   - **`reducers`**: cambios **sincrónicos**, que no van al back. Ejemplos: `abrirCarrito`, `logout`, `ocultarReserva`.
   - **Thunks** (`createAsyncThunk`): funciones **asincrónicas** que llaman al back con axios y devuelven los datos. Ejemplos: `fetchCarrito`, `login`, `crearEspacio`.
   - **`extraReducers`**: qué le pasa al estado en cada momento de un thunk:
     - `pending`: empezó el pedido (por ejemplo, `loading = true`);
     - `fulfilled`: salió bien, y los datos llegan en `action.payload`;
     - `rejected`: falló (por ejemplo, se marca un error para mostrar un mensaje).
4. **El componente** hace `dispatch(thunk(datos))`. Cuando el slice actualiza el estado, **todos** los componentes que lo leen con `useSelector` se vuelven a dibujar solos.

```
Componente ──dispatch(login(datos))──► thunk (axios.post al back)
                                            │
                     pending / fulfilled / rejected
                                            ▼
                                extraReducers del slice
                                            │ (cambia state.auth)
                                            ▼
             todos los componentes con useSelector(state => state.auth) se actualizan
```

---

## 3. Ejemplos

### Ejemplo 1: el inicio de sesión (`LoginForm.jsx` + `authSlice.js`)

**Antes**, `LoginForm` recibía por props `onLogin`, `cuentaDesactivada` y `onLimpiarAviso`, y hacía el pedido él mismo:

```js
apiFetch('/api/auth/login', { method: 'POST', body: datosAEnviar, auth: false })
  .then((res) => res.json())
  .then((data) => {
    localStorage.setItem('jwtToken', data.token)
    onLogin(data)
  })
```

**Ahora** solo recibe `idioma`, `setIdioma`, `tema` y `onToggleTema` (cosas de la interfaz, no de la sesión):

```js
const dispatch = useDispatch()
const { cuentaDesactivada, errorLogin } = useSelector((state) => state.auth)
...
dispatch(login(datosAEnviar))
```

Y en `authSlice.js` está el resto:

```js
export const login = createAsyncThunk('auth/login', async (datos) => {
  const { data } = await axios.post(`${API_URL}/api/auth/login`, datos)
  // en la migración acá se guardaba el token con localStorage; ahora lo persiste redux-persist (sección 7)
  return data
})
...
.addCase(login.fulfilled, (state, action) => {
  state.token = action.payload.token
  state.rol = action.payload.rol
  state.isLogged = true
})
.addCase(login.rejected, (state, action) => {
  if (action.error.message.includes('403')) state.cuentaDesactivada = true // cuenta dada de baja
  else state.errorLogin = true // usuario o contraseña incorrectos
})
```

`App.jsx` tiene un `useEffect` que mira `isLogged` y `rol`. Cuando cambian, redirige: al catálogo si es cliente y al panel si es administrador. Hoy además muestra antes la pantalla de "Bienvenido".

### Ejemplo 2: el carrito (`carritoSlice.js`)

- **Agregar:** `ReservaWidgetForm`, en el detalle de un espacio, hace `dispatch(agregarAlCarrito({ espacioId, checkIn, checkOut }))`.
- **Respuesta del back:** `agregarAlCarrito.fulfilled` guarda en `state.data` el carrito que devolvió el back y abre el panel (`abierto = true`).
- **Quiénes se enteran:** sin que nadie les pase nada, se actualizan solos:
  - `Navigation`, que lee `state.carrito.data.items.length` para el número del ícono;
  - `CarritoDrawer`, que lee `abierto` y `data`;
  - `CheckoutResumen`.
- **Checkout:** `CheckoutResumen` hace `dispatch(confirmarCheckout())`. Si sale bien, el slice marca `checkoutExitoso` y la pantalla navega a Mis Reservas.

Más tarde se le agregaron dos cosas siguiendo el mismo esquema:
- **`abrirAlAgregar` y `avisoMapa`:** en el recorrido virtual el carrito no se abre al agregar; aparece un ícono de aviso.
- **Volver a pedir el carrito al abrir el panel y al entrar al checkout:** el back saca los ítems vencidos cada vez que se lo pide. (Antes se pedía cada 20 segundos; se sacó, ver 7.4.)

### Ejemplo 3: estado local contra estado global (`AdminEspacioRow.jsx`)

- El precio que el admin está escribiendo en una fila es estado **local** (`useState`), porque solo le importa a esa fila.
- Al tocar "Guardar", la fila avisa a `AdminEspacios`, que hace `dispatch(actualizarEspacio({ ...espacio, precioBase }))`.
- Cuando el `fulfilled` actualiza la lista en `state.espacios.items`, la tabla se redibuja con el dato que confirmó el back y aparece el mensaje de éxito (`exito`).

---

## 4. Archivos modificados en la migración (35)

**Configuración**
- `package.json`, `package-lock.json`: se agregaron `@reduxjs/toolkit`, `react-redux` y `axios`.
- `src/main.jsx`: `<Provider store={store}>`.
- `src/utils/api.js`: se sacó `apiFetch`; quedaron `API_URL` y `conToken()`.
- `src/i18n/textos.js`: textos de error nuevos.

**App y estructura**
- `src/App.jsx`: perdió casi todo el `useState` global y las funciones que pasaba por props. Quedaron las redirecciones por rol, el idioma, el tema y el espacio seleccionado del modal.
- `components/layout/MainLayout.jsx`, `components/layout/Navigation.jsx`: leen sesión, carrito y buzón del store.

**Autenticación**
- `components/auth/LoginForm.jsx`, `components/auth/RegisterForm.jsx`: usan `login` y `register`.
- `views/LoginView.jsx`, `views/RegisterView.jsx`: dejan de pasar la sesión por props.

**Catálogo y detalle**
- `components/catalogo/EspacioList.jsx` y `EspacioList.css`: `fetchEspacios`.
- `components/detalle/CalendarioDisponibilidad.jsx`: `fetchFechasOcupadas`.
- `components/detalle/ReservaWidgetForm.jsx`: `agregarAlCarrito`.
- `components/detalle/DetalleEspacioModal.jsx`, `views/DetalleEspacioView.jsx`.

**Carrito y reservas**
- `components/carrito/CarritoDrawer.jsx`: `eliminarDelCarrito` y `cerrarCarrito`.
- `components/carrito/CheckoutResumen.jsx`, `views/CheckoutView.jsx`: `confirmarCheckout`.
- `components/reservas/MisReservasList.jsx`, `views/MisReservasView.jsx`: `fetchMisReservas`, `cancelarReserva` y `ocultarReserva`.
- `components/reservas/BuzonDrawer.jsx`: `leerNotificacion`.

**Administración**
- `components/admin/espacios/AdminEspacios.jsx`, `AdminEspacioForm.jsx`, `AdminEspacioRow.jsx`.
- `components/admin/reservas/AdminReservas.jsx`, `AdminReservaRow.jsx`.
- `components/admin/usuarios/AdminUsuarios.jsx`.
- `views/AdminEspaciosView.jsx`, `views/AdminReservasView.jsx`, `views/AdminUsuariosView.jsx`.

**Mapa**
- `views/Mapa3DView.jsx`, `views/AdminMapa3DView.jsx`: pasaron a leer los espacios del store. Después el primero se reemplazó por el recorrido virtual nuevo y el segundo se borró.

---

## 5. Archivos nuevos (8, todos en `src/Redux/`)

| Archivo | Qué guarda | Thunks (van al back) | Acciones sincrónicas |
|---|---|---|---|
| `store.js` | une los 7 slices | | |
| `authSlice.js` | `token`, `rol`, `nombreUsuario`, `isLogged`, `cuentaDesactivada`, `errorLogin`, `errorRegistro` | `login`, `register`, `fetchPerfil` | `logout`, `limpiarAvisos` |
| `carritoSlice.js` | `data` (el carrito), `abierto`, `errorAgregar`, `errorEliminar`, `errorCheckout`, `checkoutExitoso` (+ `abrirAlAgregar`, `avisoMapa`) | `fetchCarrito`, `agregarAlCarrito`, `eliminarDelCarrito`, `confirmarCheckout` | `abrirCarrito`, `cerrarCarrito`, `limpiarErroresCarrito`, `reiniciarCheckout`, `vaciarCarrito` (+ `setAbrirAlAgregar`) |
| `reservasSlice.js` | `items`, `notificaciones`, `ocultasIds`, `loading`, `errorCancelar` | `fetchMisReservas`, `cancelarReserva`, `leerNotificacion` | `ocultarReserva`, `limpiarReservas` |
| `espaciosSlice.js` | `items`, `loading`, `error`, `fechasOcupadas` | `fetchEspacios`, `fetchFechasOcupadas` | |
| `adminEspaciosSlice.js` | `items`, `loading`, `error`, `exito`, `guardadoId` | `fetchAdminEspacios`, `crearEspacio`, `actualizarEspacio`, `cambiarEstadoEspacio` (+ la función `subirImagen`) | |
| `adminReservasSlice.js` | `items`, `loading`, `errorCancelar` | `fetchAdminReservas`, `cancelarReservaAdmin` | |
| `adminUsuariosSlice.js` | `items`, `loading`, `error` | `fetchUsuarios`, `cambiarEstadoUsuario`, `cambiarRolUsuario` | |

Lo marcado con (+) se agregó después de la migración, con el mismo esquema. `adminEspaciosSlice.js` después se unió a `espaciosSlice.js` (ver sección 7).

---

## 6. Cómo se relacionan

```
main.jsx ──Provider──► store.js ──► authSlice, preferenciasSlice, carritoSlice, reservasSlice,
          + PersistGate                espaciosSlice, adminReservasSlice, adminUsuariosSlice
                                                   │
                                     (todos usan axios + utils/api.js: API_URL, conToken)
                                                   │
                                              back (Spring Boot)
```

Qué componentes usan cada slice (con `useSelector` para leer y `dispatch` para pedir cambios):

- **`authSlice`**: `App` (redirecciones y cierre de sesión), `LoginForm`, `RegisterForm`, `Navigation`, `MainLayout`, `ReservaWidgetForm` (si hay sesión) y `MenuPausa` (menú de pausa del recorrido).
- **`carritoSlice`**: `ReservaWidgetForm` (agregar), `CarritoDrawer`, `CheckoutResumen`, `Navigation` (número del ícono), `MainLayout` (actualización periódica), `DetalleEspacioModal` y `Mapa3DView` (aviso del carrito).
- **`reservasSlice`**: `MisReservasList`, `BuzonDrawer`, `Navigation` (número del buzón) y `App` (las carga al iniciar sesión).
- **`espaciosSlice`**: `EspacioList` (catálogo), `CalendarioDisponibilidad`, `Mapa3DView` (nombre y precio de cada construcción) y el panel del admin (`AdminEspacios` y `AdminEspacioForm`).
- **Slices del admin**: cada uno con su panel. `adminReservasSlice` con `AdminReservas`; `adminUsuariosSlice` con `AdminUsuarios`.

Algunos slices dependen de otros a través de `App`: al hacer `logout`, `App` también despacha `vaciarCarrito` y `limpiarReservas`. Así el siguiente usuario no ve los datos del anterior.

---

## 7. Correcciones después de la revisión de la profesora

La profesora marcó tres problemas. Así se resolvieron, con lo visto en clase.

### 7.1 Persistencia: la sesión se perdía al recargar

- **Qué pasaba:** al apretar F5 se perdían la sesión, el idioma y el tema. `App` borraba el token a propósito al arrancar, y el `initialState` de `authSlice` empezaba siempre vacío.
- **Qué se hizo, con `redux-persist`:**
  - En `store.js`, `persistReducer` envuelve dos reducers y guarda su estado en `localStorage` cada vez que cambia:
    - `auth`, con `whitelist: ['token', 'rol', 'nombreUsuario', 'isLogged']` (los avisos de error no se guardan);
    - `preferencias` (idioma y tema), entero.
  - `persistStore(store)` crea el `persistor`, y en `main.jsx` `<PersistGate persistor={persistor}>` espera a que se recupere lo guardado antes de mostrar la app. Sin eso, `App` arrancaría un instante con la sesión vacía y mandaría al login.
  - El idioma y el tema pasaron de `useState` en `App` a un slice nuevo, `preferenciasSlice` (`cambiarIdioma`, `alternarTema`), para que se persistan igual que la sesión.
  - Se sacó todo el `localStorage` manual: el efecto de `App` que borraba el token, los `setItem` de los thunks y los `removeItem` del cierre de sesión. Al hacer `logout`, redux-persist guarda la sesión vacía solo.
  - El token ahora se lee del store: cada thunk usa `getState` (segundo parámetro del thunk) y se lo pasa a `conToken(token)`. `subirImagen`, que no es un thunk, recibe el token del componente.
  - Si el back rechaza el token guardado (venció o es inválido), `fetchPerfil.rejected` cierra la sesión. Si el back está apagado, no se toca nada. `fetchPerfil` corre solo cuando aparece el token (al iniciar sesión o al recargar), ver 7.4.
- **Lo que no se persiste:** el carrito y las reservas viven en el back. Cuando hay sesión, `App` los vuelve a pedir.
- **Detalle técnico:** el `middleware` del store ignora las acciones internas de redux-persist (`FLUSH`, `REHYDRATE`, `PERSIST`, etc.), porque llevan funciones y Redux Toolkit avisaría que no son serializables. El almacenamiento se importa de `redux-persist/es/storage` (la versión de módulos que entiende Vite).

### 7.2 Un solo slice para los espacios

- **Qué pasaba:** `espaciosSlice` (catálogo) y `adminEspaciosSlice` (panel) guardaban cada uno su lista de los mismos espacios, con dos thunks (`fetchEspacios` y `fetchAdminEspacios`). El mismo dato estaba dos veces en el store: si el admin cambiaba un precio, se actualizaba una lista y la otra quedaba vieja.
- **Qué se hizo:** `adminEspaciosSlice.js` se borró y sus thunks (`crearEspacio`, `actualizarEspacio`, `cambiarEstadoEspacio`, más la función `subirImagen`) pasaron a `espaciosSlice.js`. Hay una sola lista: `state.espacios.items`.
- **Lo que se mantuvo:** las dos rutas del back. Ahí sí hay una razón: `/api/espacios` es pública y devuelve solo los activos; `/api/admin/espacios` pide token de administrador y devuelve también los que están en mantenimiento. Por eso `fetchEspacios(esAdmin)` elige la ruta según el argumento: el catálogo y el recorrido llaman `fetchEspacios()`, y el panel `fetchEspacios(true)`.
- **Nombres:** los mensajes del panel quedaron como `errorAdmin`, `exito` y `guardadoId`, para no mezclarlos con `error` (falló la carga del catálogo).

### 7.3 `Mapa3DView.jsx` componentizado

- **Qué pasaba:** la vista tenía 460 líneas y dibujaba todo en su propio `return`.
- **Qué se hizo:** la vista quedó como **contenedor**: tiene el estado del recorrido y la conexión con el motor 3D. Lo que se ve encima pasó a seis componentes en `components/mapa3d/`: `AyudaControles`, `BotonCarritoMapa`, `DestinosAereos`, `MenuPausa`, `AvisoCercania` y `PanelCasa`. Las funciones que relacionan el mapa con los espacios del back (`nombreCorto`, `espacioDe`, `espaciosDeLaCasa`, `DESTINOS`) pasaron a `mapa3d/espaciosMapa.js`.
- **Por qué el estado quedó en la vista:** el motor y la interfaz tienen que ponerse de acuerdo (si se abre el menú, el motor se pausa; si se elige un lugar, se suelta el mouse). Con el estado en el padre común hay un solo lugar que decide, y los hijos solo reciben props.
- El detalle de cada componente está en `4_GUION_RECORRIDO_VIRTUAL.md`, Parte 1b.

### 7.4 Pedidos de más y DOM manipulado a mano

Después de las tres correcciones revisamos otras dos cosas parecidas.

**Pedidos que se repetían sin necesidad**
- **Perfil:** `App` despachaba `fetchPerfil()` en cada cambio de pantalla, para enterarse si el admin había desactivado la cuenta. Ahora corre solo cuando aparece el token (dependencias `[token, dispatch]`).
- **Cómo se detecta ahora la cuenta desactivada:** el back responde **401** a cualquier pedido con el token de una cuenta desactivada. En `authSlice` hay un `addMatcher` que escucha **todas** las acciones `rejected` de cualquier slice (menos `login` y `register`). Si el error es 401, cierra la sesión y marca `cuentaDesactivada`. App ve el aviso y manda al login.
  - *"`addMatcher` es como `addCase`, pero en vez de una acción recibe una condición. Así `authSlice` se entera de un 401 en el carrito, en las reservas o donde sea, sin que cada slice tenga que avisarle."*
- **Carrito:** `MainLayout` lo pedía cada 20 segundos con `setInterval`. Ahora se pide al abrir el panel y al entrar al checkout, que es cuando hay que mostrarlo al día. Agregar y eliminar ya devuelven el carrito actualizado.

**DOM manipulado a mano**
- **Qué pasaba:** algunas transiciones creaban elementos con `document.createElement`, los agregaban con `appendChild` y les cambiaban `element.style`. La profesora marcó que en React eso no se hace: lo que se ve tiene que salir del estado.
- **Qué se hizo:**
  - `utils/pantallaMensaje.js` → componente `components/ui/PantallaMensaje.jsx`. App guarda `mensaje` en un `useState` y la animación es un `@keyframes`.
  - `utils/fundido.js` y `components/ui/LinkFundido.jsx` → borrados. Los links son `Link` comunes, y cada pantalla aparece con un fundido CSS: `MainLayout` envuelve el `<Outlet />` en un `div` con `key={pathname}`.
  - Transición del recorrido (la página se mete en el cartel de la entrada): antes, al hacer clic en "Recorrido virtual", `capturarPagina()` clonaba el HTML de la página con `cloneNode` y lo agregaba con `appendChild`, y en cada cuadro se le cambiaba `poster.style`. Ahora la hace el componente `components/mapa3d/TransicionPoster.jsx`: recibe el catálogo como `children` (un componente de React, no una copia) y lo mueve con el atributo `style` del JSX, calculado desde un estado (`marco`) que el motor actualiza en cada cuadro. `posterPagina.js` quedó solo para sacarle la foto a la página para el póster: lee posiciones y estilos, no cambia nada.
  - Al volver del mapa se navega con `state: { desdeMapa: true }`, para que `MainLayout` no le sume el fundido de entrada al catálogo.
  - `CatalogoView`: `document.getElementById('espacios')` → `useRef`.
  - `Mapa3DView`: `document.pointerLockElement` → `motor.estaBloqueado()`. El motor es el dueño del canvas, así que la pregunta va a él.
- **Lo que queda y por qué está bien:** `document.getElementById('root')` en `main.jsx` (es donde React se monta) y el `<div ref={contenedorRef}>` donde Three.js pone su canvas. Así se integra una librería que no es de React: React crea el contenedor y le pasa la referencia.
