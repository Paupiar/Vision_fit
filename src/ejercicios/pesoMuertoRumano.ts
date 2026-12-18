// PESO MUERTO RUMANO (vista lateral). Grupo: piernas.
// Conteo con el ángulo de la cadera (hombro-cadera-rodilla): de pie = reposo, se bisagra la cadera llevando el
// tronco hacia delante y cuenta al volver a estar erguido.
// Avisos:
// - Rodillas demasiado flexionadas: el ángulo de la rodilla baja de 140º durante 3 fotogramas seguidos (se
//   convierte en una sentadilla en vez de una bisagra de cadera).
// - Barra lejos de las piernas: la distancia horizontal muñeca-tobillo supera media tibia durante 3 fotogramas
//   seguidos (se normaliza por la longitud rodilla-tobillo). Si no se ve la muñeca, queda "no evaluado".
// No se mide la curvatura de la espalda: con hombro y cadera solo se ve una recta, no la forma de la columna.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_PESO_MUERTO_RUMANO en parametros.ts.
import { PARAMETROS_PESO_MUERTO_RUMANO as P } from './parametros';
import { anguloPuntos, opcional, puntosValidos } from './motorEjercicio';
import type { DefinicionEjercicio, PuntosEjercicio } from './motorEjercicio';

// Separación horizontal muñeca-tobillo en tibias; null si falta algún punto.
function separacionBarra(p: PuntosEjercicio): number | null {
  if (!puntosValidos(p, 'muneca', 'tobillo', 'rodilla')) return null;
  const tibia = Math.hypot(p.rodilla!.x - p.tobillo!.x, p.rodilla!.y - p.tobillo!.y);
  return tibia < 1e-6 ? null : Math.abs(p.muneca!.x - p.tobillo!.x) / tibia;
}

export const DEFINICION_PESO_MUERTO_RUMANO: DefinicionEjercicio = {
  id: 'peso-muerto-rumano',
  principal: { etiqueta: 'Ángulo de la cadera', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'cadera', 'rodilla') },
  umbrales: P.conteo,
  textoRecorrido: 'Bisagra de cadera insuficiente',
  reglas: [
    { tipo: 'persistente', id: 'rodilla', texto: 'Rodillas demasiado flexionadas', etiqueta: 'Rodilla', unidad: '°', extremo: 'min',
      medir: p => opcional(anguloPuntos(p, 'cadera', 'rodilla', 'tobillo')),
      supera: v => v < P.anguloMinimoRodilla, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Rodilla no evaluable', consejo: 'Flexiona menos las rodillas: lleva la cadera atrás', textoBien: 'Rodillas correctas' },
    { tipo: 'persistente', id: 'barra', texto: 'Barra lejos de las piernas', etiqueta: 'Barra', unidad: '', extremo: 'max',
      medir: separacionBarra, supera: v => v > P.separacionMaximaBarra, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Barra no evaluable (muñeca no visible)', consejo: 'Baja la barra pegada a las piernas', textoBien: 'Barra cerca' },
  ],
  textos: { preparar: 'Ponte de pie con la barra en las manos', empezar: 'Lleva la cadera atrás e inclina el tronco',
    moviendo: 'Sigue bajando con la espalda recta', objetivo: 'Bisagra completa: sube apretando glúteos', perdida: 'Recupera el cuerpo en la imagen' },
};
