import { CONSTRUCCIONES, LLEGADA, SENDEROS, aTerreno } from './plano'

// Relación entre las construcciones del mapa 3D y los espacios que manda el back

// Palabra del nombre que identifica a cada cabaña del mapa (variante del modelo) entre los espacios del back
const CLAVE_CABANA = { cedro: 'Cedro', pinos: 'Pinos', roble: 'Roble', arroyo: 'Ciprés' } // la variante "arroyo" del modelo es la Cabaña del Ciprés
const TIPOS_CASA = ['HABITACION_CASA_PRINCIPAL', 'SALON_COMIDA_CASA_PRINCIPAL']

// Lugares donde se puede aparecer desde la vista aérea: frente al galpón, frente a la casa y en el cruce de las cabañas
const porId = Object.fromEntries(CONSTRUCCIONES.map((c) => [c.id, c]))
const cruceCabanas = SENDEROS[0].puntos[SENDEROS[0].puntos.length - 1]
export const DESTINOS = [
  { clave: 'irGalpon', punto: aTerreno(porId.galpon, 0, LLEGADA.galpon + 3), mira: [porId.galpon.x, porId.galpon.z] },
  { clave: 'irCasa', punto: aTerreno(porId.casa, 0, LLEGADA.casa + 2), mira: [porId.casa.x, porId.casa.z] },
  { clave: 'irCabanas', punto: cruceCabanas, mira: [porId.pinos.x, porId.pinos.z] }
]

// Nombre en el idioma elegido ("Cabaña del Cedro / Cedar Hollow Cabin")
export function nombreCorto(nombre, idioma) {
  const partes = nombre.split('/')
  return (idioma === 'en' && partes[1] ? partes[1] : partes[0]).trim()
}

// Espacio del back que corresponde a una construcción del mapa (la casa principal tiene varios: ver espaciosDeLaCasa)
export function espacioDe(datos, espacios) {
  if (datos.tipo === 'cabana') return espacios.find((e) => e.tipo === 'CABANA' && e.nombre.includes(CLAVE_CABANA[datos.variante]))
  if (datos.tipo === 'galpon') return espacios.find((e) => e.tipo === 'GALPON_FIESTAS')
  return null
}

export function espaciosDeLaCasa(espacios) {
  return espacios.filter((e) => TIPOS_CASA.includes(e.tipo))
}
