import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dibujarPoster } from '../../mapa3d/posterPagina'

// Transición entre el sitio y el recorrido: la página "es" el póster del cartel de la entrada.
//
// - Mientras se arma el mapa ('cargando') se ve la página a pantalla completa (la reciben como children).
// - Entrada ('entrada'): se le saca una foto a la página para el póster, la cámara arranca pegada al cartel y
//   retrocede. En cada cuadro el motor avisa dónde está el póster en la pantalla; la página se achica acompañándolo
//   y se desvanece. Al terminar pasa a 'libre'.
// - Vuelta ('vuelta'): la cámara se acerca al cartel, la página reaparece siguiendo al póster hasta ocupar la
//   pantalla y ahí se va al catálogo, que queda en el mismo lugar.
//
// Todo lo que se ve sale del estado `marco` y del atributo style del JSX: no se cambia el DOM a mano.
// La página llega como children: así, cuando cambia `marco` (60 veces por segundo), React vuelve a dibujar solo
// este div y no el catálogo entero (el elemento children es el mismo de antes).
function TransicionPoster({ motorRef, fase, setFase, tema, idioma, children }) {
  const navigate = useNavigate()
  const posterRef = useRef(null)
  // rect: rectángulo del póster en pantalla (px) que da el motor; null = pantalla completa
  const [marco, setMarco] = useState({ rect: null, opacidad: 1 })

  // Entrada: foto de la página para el póster y la cámara retrocede desde el cartel
  useEffect(() => {
    if (fase !== 'entrada') return
    let cancelado = false
    dibujarPoster(posterRef.current).then((lienzo) => {
      const motor = motorRef.current
      if (cancelado || !motor) return
      motor.setPoster(lienzo)
      motor.empezarTransicion({
        // la página se desvanece en la segunda mitad del recorrido de la cámara
        alMover: (rect, avance) => setMarco({ rect, opacidad: Math.max(0, Math.min(1, 1 - (avance - 0.5) / 0.35)) }),
        alTerminar: () => {
          // queda montada pero invisible y en su tamaño real, para volver a sacarle la foto si cambia el tema
          setMarco({ rect: null, opacidad: 0 })
          setFase('libre')
          motor.bloquear() // si el navegador no lo permite (hace falta un clic reciente), el primer clic lo toma
        }
      })
    })
    return () => {
      cancelado = true
    }
  }, [fase, motorRef, setFase])

  // Vuelta: la página aparece siguiendo al póster mientras la cámara se acerca; al cubrir la pantalla se cambia
  // de ruta. Se avisa con `state` que se viene del mapa, para que el catálogo no haga su fundido de entrada.
  useEffect(() => {
    if (fase !== 'vuelta' || !motorRef.current) return
    motorRef.current.empezarVuelta({
      alMover: (rect, avance) => setMarco({ rect, opacidad: Math.min(1, avance / 0.6) }),
      alTerminar: () => navigate('/catalogo', { state: { desdeMapa: true } })
    })
  }, [fase, motorRef, navigate])

  // Cambio de tema o de idioma ya recorriendo: nueva foto de la página para el póster (aparece con un fundido)
  const anterior = useRef(tema + idioma)
  useEffect(() => {
    if (fase !== 'libre' || anterior.current === tema + idioma || !motorRef.current) return
    anterior.current = tema + idioma
    let cancelado = false
    dibujarPoster(posterRef.current).then((lienzo) => {
      if (!cancelado && motorRef.current) motorRef.current.setPoster(lienzo, true)
    })
    return () => {
      cancelado = true
    }
  }, [tema, idioma, fase, motorRef])

  // Pasa el rectángulo del póster a un transform: se mueve hasta su esquina y se escala a su tamaño
  // (la página mide lo mismo que la ventana)
  const { rect, opacidad } = marco
  const estilo = rect
    ? {
        transform: `translate(${rect.x}px, ${rect.y}px) scale(${rect.ancho / innerWidth}, ${rect.alto / innerHeight})`,
        opacity: opacidad
      }
    : { opacity: opacidad }

  return (
    <div ref={posterRef} className="mapa3d-poster" style={estilo} aria-hidden="true">
      {children}
    </div>
  )
}

export default TransicionPoster
