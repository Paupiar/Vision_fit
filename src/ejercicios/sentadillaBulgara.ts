// SENTADILLA BÚLGARA (vista lateral, pierna delantera; el pie trasero apoyado en un banco). Grupo: piernas.
// Conteo con el ángulo de la rodilla delantera (cadera-rodilla-tobillo): de pie = reposo, se baja flexionando la
// rodilla y cuenta al volver arriba.
// Aviso:
// - Tronco demasiado inclinado: la inclinación hombro-cadera supera 35º durante 3 fotogramas seguidos.
//   Si no se ve el hombro, queda "no evaluado".
// No se mide el valgo de la rodilla: de lado va hacia la cámara y no se ve en 2D.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_SENTADILLA_BULGARA en parametros.ts.
import { PARAMETROS_SENTADILLA_BULGARA as P } from './parametros';
import { anguloPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_SENTADILLA_BULGARA: DefinicionEjercicio = {
  id: 'sentadilla-bulgara',
  principal: { etiqueta: 'Ángulo de la rodilla', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'cadera', 'rodilla', 'tobillo') },
  umbrales: P.conteo,
  textoRecorrido: 'Profundidad insuficiente',
  reglas: [
    { tipo: 'persistente', id: 'tronco', texto: 'Exceso de inclinación del tronco', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
      medir: p => inclinacionTronco(p), supera: v => v > P.inclinacionMaximaTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco no evaluable (hombro no visible)', consejo: 'Mantén el tronco más erguido', textoBien: 'Tronco correcto' },
  ],
  textos: { preparar: 'Ponte de pie con el pie trasero en el banco', empezar: 'Baja flexionando la rodilla delantera',
    moviendo: 'Sigue bajando', objetivo: 'Profundidad alcanzada: sube', perdida: 'Recupera la pierna delantera en la imagen' },
};
