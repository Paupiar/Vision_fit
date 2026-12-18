// PARÁMETROS DE TODA LA APP: todos los umbrales están aquí, en un solo sitio.
// Se ajustaron con mis grabaciones de prueba; cambiar un número aquí cambia el análisis sin tocar la lógica.
// CALIDAD: un punto de MediaPipe solo se usa si su visibilidad es >= 0,7 (filtro propio, más exigente que el 0,5 de MediaPipe).
// segmentoMinimo evita dividir entre cero si dos puntos coinciden.
export const CALIDAD = { visibilidadMinima: 0.7, segmentoMinimo: 1e-6 };
// CURL (ángulo del codo hombro-codo-muñeca, en grados):
// - extension 160: brazo estirado -> "preparado" (y cierre del intento al volver)
// - inicio 140: por debajo empieza el intento (activo)
// - flexion 50: flexión completa -> suma una repetición
// - excursionMinima 35 y framesMovimientoMinimos 3: un intento parcial solo cuenta si se ha movido al menos 35º durante 3 fotogramas
// - framesErrorConsecutivos 3: un aviso salta si se supera el límite 3 fotogramas seguidos
// - desplazamientos máximos (codo y tronco), normalizados por la longitud del segmento; en vídeo son algo más tolerantes
export const PARAMETROS_CURL = {
  extension: 160, flexion: 50, inicio: 140, excursionMinima: 35, framesErrorConsecutivos: 3, framesMovimientoMinimos: 3,
  camara: { desplazamientoMaximoCodo: 0.25, desplazamientoMaximoHombro: 0.13 },
  video: { desplazamientoMaximoCodo: 0.30, desplazamientoMaximoHombro: 0.16 },
};
// SENTADILLA (ángulo de la rodilla cadera-rodilla-tobillo): 160 de pie, 140 empieza, 100 profundidad suficiente.
// inclinacionMaxima 50: grados máximos del tronco respecto a la vertical.
// pie: el talón se da por levantado si el ángulo del pie (talón-punta) cambia >= 12º respecto al de pie, 3 fotogramas seguidos;
// el pie solo se evalúa si se ve más largo que el 18 % de la tibia (si no, está demasiado escorzado).
export const PARAMETROS_SENTADILLA = {
  arriba: 160, inicio: 140, abajo: 100, inclinacionMaxima: 50,
  pie: { elevacionMinima: 12, framesConsecutivos: 3, longitudMinimaRespectoTibia: 0.18 },
};
// PRESS DE HOMBRO (vista frontal, los dos codos): 60 abajo, 140 arriba, extensión mínima 140, intento parcial con 25º de recorrido.
// Simetría: diferencia > 15º entre brazos en >= 20 % de los fotogramas -> aviso de descompensación.
export const PARAMETROS_PRESS = {
  abajo: 60, arriba: 140, extensionMinima: 140, excursionMinima: 25, framesMovimientoMinimos: 3,
  diferenciaMaxima: 15, porcentajeDescompensado: 20,
};
// --------------------------------------------------
// EJERCICIOS NUEVOS: TODOS LOS UMBRALES SON PROVISIONALES ("a calibrar").
// Son valores iniciales razonados, todavía sin medir en grabaciones reales; hay que calibrarlos con unos vídeos
// y evaluarlos con otros distintos antes de darlos por buenos.
// --------------------------------------------------
// FLEXIONES (vista lateral, ángulo del codo hombro-codo-muñeca, en grados). A calibrar:
// - arriba 155: brazos extendidos -> "preparado" y cierre del intento al volver
// - inicio 140: por debajo empieza el intento (histéresis con arriba)
// - abajo 90: bajada suficiente -> la repetición contará al volver arriba
// - excursionMinima 30 y framesMovimientoMinimos 3: un intento sin bajada suficiente solo se registra si se
//   movió al menos 30º durante 3 fotogramas (si no, se descarta como ruido)
// - inclinacionMaximaPlancha 45: la línea hombro-cadera debe estar a <= 45º de la horizontal para estar "en plancha"
//   (evita contar flexiones de codo hechas de pie)
// - desviacionMaximaCadera 20: la cadera es incorrecta si el ángulo hombro-cadera-tobillo se aleja más de 20º de 180º
// - framesErrorConsecutivos 3: el aviso de cadera salta si se supera el límite 3 fotogramas seguidos
export const PARAMETROS_FLEXIONES = {
  arriba: 155, inicio: 140, abajo: 90, excursionMinima: 30, framesMovimientoMinimos: 3,
  inclinacionMaximaPlancha: 45, desviacionMaximaCadera: 20, framesErrorConsecutivos: 3,
};
// ZANCADA (vista lateral, ángulo de la rodilla DELANTERA cadera-rodilla-tobillo, en grados). A calibrar:
// - arriba 160: pierna delantera casi extendida -> "preparado" y cierre del intento al volver
// - inicio 140: por debajo empieza el intento (histéresis con arriba)
// - abajo 100: profundidad suficiente (la técnica habitual busca unos 90º; se deja margen para el ruido de MediaPipe)
// - excursionMinima 25 y framesMovimientoMinimos 3: un intento sin profundidad solo se registra si se movió al
//   menos 25º durante 3 fotogramas
// - inclinacionMaxima 30: grados máximos del tronco (hombro-cadera) respecto a la vertical; más estricto que los
//   50º de la sentadilla porque en la zancada el tronco debe ir casi vertical
// - framesErrorConsecutivos 3: el aviso del tronco salta si se supera el límite 3 fotogramas seguidos
export const PARAMETROS_ZANCADA = {
  arriba: 160, inicio: 140, abajo: 100, excursionMinima: 25, framesMovimientoMinimos: 3,
  inclinacionMaxima: 30, framesErrorConsecutivos: 3,
};
// ELEVACIONES LATERALES (vista frontal, los dos brazos; ángulo cadera-hombro-codo de cada lado, en grados). A calibrar:
// - abajo 30: los dos brazos por debajo -> posición baja (inicio y cierre del intento)
// - arriba 80: los dos brazos por encima -> altura del hombro alcanzada (la repetición contará al bajar)
// - alturaMaxima 105: por encima, el brazo sube más allá del hombro (90º = brazo horizontal; 15º de margen)
// - framesErrorConsecutivos 3: el aviso de altura salta si un brazo supera alturaMaxima 3 fotogramas seguidos
// - excursionMinima 25 y framesMovimientoMinimos 3: un intento sin llegar arriba solo se registra si subió al
//   menos 25º sobre la posición baja durante 3 fotogramas
// - diferenciaMaxima 15 y porcentajeDescompensado 20: misma regla de simetría que el press (diferencia > 15º
//   entre brazos en >= 20 % de los fotogramas del intento), con sus propios valores para calibrarlos por separado
export const PARAMETROS_ELEVACIONES = {
  abajo: 30, arriba: 80, alturaMaxima: 105, framesErrorConsecutivos: 3,
  excursionMinima: 25, framesMovimientoMinimos: 3, diferenciaMaxima: 15, porcentajeDescompensado: 20,
};
// SENTADILLA FRONTAL (vista frontal). Ejercicio separado de la sentadilla lateral, que no cambia. A calibrar:
// De frente el muslo se acerca a la cámara y el ángulo cadera-rodilla-tobillo apenas cambia en 2D, así que el
// conteo usa la ALTURA RELATIVA DE LA CADERA: (y de la rodilla - y de la cadera) / longitud de la tibia, media de
// los dos lados. Vale ~1 de pie y ~0 con el muslo paralelo al suelo.
// - arriba 0.8: de pie -> "preparado" y cierre del intento al subir
// - inicio 0.7: por debajo empieza el intento (histéresis con arriba)
// - abajo 0.35: profundidad suficiente (cadera cerca de la altura de la rodilla)
// - excursionMinima 0.2 y framesMovimientoMinimos 3: un intento sin profundidad solo se registra si bajó al menos
//   0,2 durante 3 fotogramas
// VALGO (rodillas hacia dentro): ratio = distancia horizontal entre rodillas / distancia horizontal entre tobillos.
// - ratioMinimoRodillas 0.8: por debajo, las rodillas se han cerrado respecto a los pies
// - framesErrorConsecutivos 3: el aviso salta si el ratio está por debajo 3 fotogramas seguidos
// - separacionMinimaTobillos 0.5: si los tobillos están más juntos que el 50 % del ancho de caderas, el ratio no
//   es fiable (dividiría por casi cero) y el valgo queda "no evaluado"
export const PARAMETROS_SENTADILLA_FRONTAL = {
  arriba: 0.8, inicio: 0.7, abajo: 0.35, excursionMinima: 0.2, framesMovimientoMinimos: 3,
  ratioMinimoRodillas: 0.8, framesErrorConsecutivos: 3, separacionMinimaTobillos: 0.5,
};
// EXTENSIÓN DE TRÍCEPS POR ENCIMA DE LA CABEZA (lateral). A calibrar:
// - conteo con el ángulo del codo: reposo >= 150 (brazo extendido arriba), inicio <= 130, objetivo <= 70
//   (codo bien flexionado), excursión mínima 30º en 3 fotogramas para registrar un intento incompleto
// - giroMaximoBrazo 20: el brazo (hombro -> codo) no debe girar más de 20º respecto al reposo
// - cambioMaximoTronco 15: la inclinación del tronco no debe cambiar más de 15º (arqueo de la espalda)
// - framesErrorConsecutivos 3: persistencia de los dos avisos
export const PARAMETROS_EXTENSION_TRICEPS = {
  conteo: { reposo: 150, inicio: 130, objetivo: 70, excursionMinima: 30, framesMovimientoMinimos: 3 },
  giroMaximoBrazo: 20, cambioMaximoTronco: 15, framesErrorConsecutivos: 3,
};
// ELEVACIONES FRONTALES (lateral, ángulo cadera-hombro-codo). A calibrar:
// - conteo: reposo <= 30 (brazo abajo), inicio >= 40, objetivo >= 80 (altura del hombro); excursión mínima 25º
// - alturaMaxima 105: por encima, el brazo pasa la altura del hombro (90º = horizontal; 15º de margen)
// - cambioMaximoTronco 15: la inclinación del tronco no debe cambiar más de 15º (balanceo)
// - framesErrorConsecutivos 3: persistencia de los dos avisos
export const PARAMETROS_ELEVACIONES_FRONTALES = {
  conteo: { reposo: 30, inicio: 40, objetivo: 80, excursionMinima: 25, framesMovimientoMinimos: 3 },
  alturaMaxima: 105, cambioMaximoTronco: 15, framesErrorConsecutivos: 3,
};
// PATADA DE TRÍCEPS / KICKBACK (lateral, ángulo del codo que sube). A calibrar:
// - conteo: reposo <= 100 (codo flexionado), inicio >= 110, objetivo >= 150 (antebrazo extendido); excursión mínima 25º
// - giroMaximoBrazo 20: el brazo (hombro -> codo) no debe girar más de 20º respecto al reposo
// - inclinacionMinimaTronco 30: con menos de 30º respecto a la vertical, el tronco está demasiado erguido
// - framesErrorConsecutivos 3: persistencia de los dos avisos
export const PARAMETROS_PATADA_TRICEPS = {
  conteo: { reposo: 100, inicio: 110, objetivo: 150, excursionMinima: 25, framesMovimientoMinimos: 3 },
  giroMaximoBrazo: 20, inclinacionMinimaTronco: 30, framesErrorConsecutivos: 3,
};
// FONDOS EN PARALELAS (lateral, ángulo del codo). A calibrar:
// - conteo: reposo >= 150 (brazos extendidos), inicio <= 140, objetivo <= 95 (codos a unos 90º); excursión mínima 30º
// - inclinacionMaximaTronco 45: por encima, el tronco se inclina demasiado hacia delante
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_FONDOS = {
  conteo: { reposo: 150, inicio: 140, objetivo: 95, excursionMinima: 30, framesMovimientoMinimos: 3 },
  inclinacionMaximaTronco: 45, framesErrorConsecutivos: 3,
};
// FLEXIONES EN PICA (lateral, ángulo del codo). A calibrar:
// - conteo: reposo >= 155 (brazos extendidos), inicio <= 140, objetivo <= 95; excursión mínima 30º
// - anguloMaximoCadera 140: por encima, hombro-cadera-tobillo se abre demasiado y se pierde la "V"
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_FLEXIONES_PICA = {
  conteo: { reposo: 155, inicio: 140, objetivo: 95, excursionMinima: 30, framesMovimientoMinimos: 3 },
  anguloMaximoCadera: 140, framesErrorConsecutivos: 3,
};
// REMO INCLINADO CON BARRA (lateral, ángulo del codo). A calibrar:
// - conteo: reposo >= 150 (brazo colgando), inicio <= 135, objetivo <= 90 (barra cerca del cuerpo); excursión mínima 30º
// - inclinacionMinimaTronco 30: postura para empezar (tronco inclinado al menos 30º respecto a la vertical)
// - subidaMaximaTronco 15: el tronco no debe levantarse más de 15º respecto al reposo
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_REMO_BARRA = {
  conteo: { reposo: 150, inicio: 135, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 },
  inclinacionMinimaTronco: 30, subidaMaximaTronco: 15, framesErrorConsecutivos: 3,
};
// REMO CON MANCUERNA A UNA MANO (lateral, ángulo del codo). Mismos valores iniciales que el remo con barra, en
// un bloque propio para calibrarlos por separado (con apoyo en banco el tronco suele ir más horizontal). A calibrar:
// - conteo: reposo >= 150, inicio <= 135, objetivo <= 90; excursión mínima 30º
// - inclinacionMinimaTronco 30, subidaMaximaTronco 15, framesErrorConsecutivos 3
export const PARAMETROS_REMO_MANCUERNA = {
  conteo: { reposo: 150, inicio: 135, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 },
  inclinacionMinimaTronco: 30, subidaMaximaTronco: 15, framesErrorConsecutivos: 3,
};
// DOMINADAS (frontal, media de los dos codos). A calibrar:
// - conteo: reposo >= 150 (colgado con brazos extendidos), inicio <= 135, objetivo <= 90; excursión mínima 30º
// - alturaMinimaBarbilla 0: (y media de muñecas - y nariz) / anchura de hombros; 0 = nariz a la altura de la barra
// - diferenciaMaximaCodos 15 y porcentajeAsimetria 20: aviso de asimetría (como en el press)
export const PARAMETROS_DOMINADAS = {
  conteo: { reposo: 150, inicio: 135, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 },
  alturaMinimaBarbilla: 0, diferenciaMaximaCodos: 15, porcentajeAsimetria: 20,
};
// REMO INVERTIDO (lateral, ángulo del codo). A calibrar:
// - conteo: reposo >= 150 (brazos extendidos), inicio <= 135, objetivo <= 90; excursión mínima 30º
// - inclinacionMinimaTronco 30: postura para empezar (cuerpo inclinado bajo la barra)
// - desviacionMaximaCadera 20: hombro-cadera-tobillo no debe alejarse más de 20º de la línea recta
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_REMO_INVERTIDO = {
  conteo: { reposo: 150, inicio: 135, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 },
  inclinacionMinimaTronco: 30, desviacionMaximaCadera: 20, framesErrorConsecutivos: 3,
};
// JALÓN AL PECHO (frontal, media de los dos codos). A calibrar:
// - conteo: reposo >= 150 (brazos extendidos arriba), inicio <= 135, objetivo <= 90; excursión mínima 30º
// - diferenciaMaximaCodos 15 y porcentajeAsimetria 20: aviso de asimetría (como en el press)
export const PARAMETROS_JALON_PECHO = {
  conteo: { reposo: 150, inicio: 135, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 },
  diferenciaMaximaCodos: 15, porcentajeAsimetria: 20,
};
// SENTADILLA BÚLGARA (lateral, rodilla delantera). A calibrar:
// - conteo: reposo >= 155 (de pie), inicio <= 140, objetivo <= 100; excursión mínima 30º
// - inclinacionMaximaTronco 35: algo más permisivo que la sentadilla (con un pie atrás el tronco se inclina más)
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_SENTADILLA_BULGARA = {
  conteo: { reposo: 155, inicio: 140, objetivo: 100, excursionMinima: 30, framesMovimientoMinimos: 3 },
  inclinacionMaximaTronco: 35, framesErrorConsecutivos: 3,
};
// PESO MUERTO RUMANO (lateral, ángulo de la cadera hombro-cadera-rodilla). A calibrar:
// - conteo: reposo >= 160 (de pie), inicio <= 150, objetivo <= 115 (tronco bien inclinado); excursión mínima 25º
// - anguloMinimoRodilla 140: por debajo, las rodillas se flexionan demasiado (sentadilla)
// - separacionMaximaBarra 0,5: distancia horizontal muñeca-tobillo en tibias
// - framesErrorConsecutivos 3: persistencia de los avisos
export const PARAMETROS_PESO_MUERTO_RUMANO = {
  conteo: { reposo: 160, inicio: 150, objetivo: 115, excursionMinima: 25, framesMovimientoMinimos: 3 },
  anguloMinimoRodilla: 140, separacionMaximaBarra: 0.5, framesErrorConsecutivos: 3,
};
// HIP THRUST (lateral, ángulo de la cadera hombro-cadera-rodilla, sube). A calibrar:
// - conteo: reposo <= 130 (cadera abajo), inicio >= 140, objetivo >= 165 (casi alineado); excursión mínima 25º
// - inclinacionMinimaTronco 45: postura para empezar (espalda apoyada, tronco lejos de la vertical)
// - desviacionMaximaRodilla 25: la rodilla debería quedar cerca de 90º
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_HIP_THRUST = {
  conteo: { reposo: 130, inicio: 140, objetivo: 165, excursionMinima: 25, framesMovimientoMinimos: 3 },
  inclinacionMinimaTronco: 45, desviacionMaximaRodilla: 25, framesErrorConsecutivos: 3,
};
// STEP-UP (lateral, rodilla de la pierna del cajón, sube). A calibrar:
// - conteo: reposo <= 110 (pie en el cajón, rodilla flexionada), inicio >= 125, objetivo >= 160; excursión mínima 25º
//   (dependen de la altura del cajón)
// - inclinacionMaximaTronco 30: inclinación hombro-cadera máxima
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_STEP_UP = {
  conteo: { reposo: 110, inicio: 125, objetivo: 160, excursionMinima: 25, framesMovimientoMinimos: 3 },
  inclinacionMaximaTronco: 30, framesErrorConsecutivos: 3,
};
// ELEVACIÓN DE TALONES (lateral, ángulo del pie talón-punta, sube). A calibrar:
// - conteo: reposo <= 8 (pie plano), inicio >= 12, objetivo >= 20 (de puntillas); excursión mínima 6º
//   (el pie escorzado se descarta con PARAMETROS_SENTADILLA.pie.longitudMinimaRespectoTibia)
// - anguloMinimoRodilla 160: por debajo, se flexionan las rodillas para rebotar
// - framesErrorConsecutivos 3: persistencia del aviso
export const PARAMETROS_ELEVACION_TALONES = {
  conteo: { reposo: 8, inicio: 12, objetivo: 20, excursionMinima: 6, framesMovimientoMinimos: 3 },
  anguloMinimoRodilla: 160, framesErrorConsecutivos: 3,
};
