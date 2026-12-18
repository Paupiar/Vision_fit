// STEP-UP / SUBIDA AL CAJÓN (vista lateral, pierna que sube apoyada en el cajón). Grupo: piernas.
// Conteo con el ángulo de la rodilla de la pierna apoyada (cadera-rodilla-tobillo): pie en el cajón con la
// rodilla flexionada = reposo, se sube extendiendo la rodilla y cuenta al volver a bajar (el pie se queda en el
// cajón durante toda la serie).
// Aviso:
// - Tronco demasiado inclinado: la inclinación hombro-cadera supera 30º durante 3 fotogramas seguidos.
//   Si no se ve el hombro, queda "no evaluado".
// No se mide el impulso con la pierna de abajo: queda detrás de la otra pierna o fuera del plano y no se ve en 2D.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_STEP_UP en parametros.ts.
import { PARAMETROS_STEP_UP as P } from './parametros';
import { anguloPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_STEP_UP: DefinicionEjercicio = {
  id: 'step-up',
  principal: { etiqueta: 'Ángulo de la rodilla', unidad: '°', sentido: 'sube', medir: p => anguloPuntos(p, 'cadera', 'rodilla', 'tobillo') },
  umbrales: P.conteo,
  textoRecorrido: 'Subida incompleta',
  reglas: [
    { tipo: 'persistente', id: 'tronco', texto: 'Exceso de inclinación del tronco', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
      medir: p => inclinacionTronco(p), supera: v => v > P.inclinacionMaximaTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco no evaluable (hombro no visible)', consejo: 'Sube con el tronco erguido', textoBien: 'Tronco correcto' },
  ],
  textos: { preparar: 'Apoya un pie en el cajón', empezar: 'Sube empujando con la pierna del cajón',
    moviendo: 'Sigue subiendo', objetivo: 'Arriba: baja con control', perdida: 'Recupera la pierna en la imagen' },
};
