// HIP THRUST (vista lateral, espalda alta apoyada en un banco). Grupo: piernas.
// Conteo con el ángulo de la cadera (hombro-cadera-rodilla): cadera abajo = reposo, se sube la cadera hasta
// alinear hombro, cadera y rodilla y cuenta al volver abajo.
// Postura para empezar: tronco inclinado al menos 45º respecto a la vertical (apoyado en el banco, no de pie).
// Aviso:
// - Pies mal colocados: arriba, la rodilla se aleja más de 25º de los 90º durante 3 fotogramas seguidos (pies
//   demasiado cerca o lejos del banco). Si no se ve el tobillo, queda "no evaluado".
// No se mide la hiperextensión lumbar: hombro y cadera solo dan una recta, no la forma de la columna.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_HIP_THRUST en parametros.ts.
import { PARAMETROS_HIP_THRUST as P } from './parametros';
import { anguloPuntos, inclinacionTronco, opcional } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_HIP_THRUST: DefinicionEjercicio = {
  id: 'hip-thrust',
  principal: { etiqueta: 'Ángulo de la cadera', unidad: '°', sentido: 'sube', medir: p => anguloPuntos(p, 'hombro', 'cadera', 'rodilla') },
  umbrales: P.conteo,
  textoRecorrido: 'Extensión de cadera incompleta',
  postura: { cumple: p => (inclinacionTronco(p) ?? 0) >= P.inclinacionMinimaTronco, texto: 'Apoya la espalda en el banco' },
  reglas: [
    { tipo: 'persistente', id: 'rodilla', texto: 'Pies mal colocados', etiqueta: 'Rodilla', unidad: '°', extremo: 'max',
      medir: p => { const a = opcional(anguloPuntos(p, 'cadera', 'rodilla', 'tobillo')); return a === null ? null : Math.abs(a - 90); },
      supera: v => v > P.desviacionMaximaRodilla, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Rodilla no evaluable (tobillo no visible)', consejo: 'Coloca los pies para que la rodilla quede a 90º', textoBien: 'Rodilla a 90º' },
  ],
  textos: { preparar: 'Apoya la espalda en el banco con la cadera abajo', empezar: 'Empuja la cadera hacia arriba',
    moviendo: 'Sigue subiendo', objetivo: 'Cadera arriba: baja con control', perdida: 'Recupera el cuerpo en la imagen' },
};
