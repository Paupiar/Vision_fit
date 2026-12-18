// EXTENSIÓN DE TRÍCEPS POR ENCIMA DE LA CABEZA (vista lateral, lado que mira a la cámara). Grupo: empuje.
// Conteo con el ángulo del codo (hombro-codo-muñeca): brazo extendido arriba = reposo, se baja el peso por detrás
// de la cabeza (codo flexionado) y cuenta al volver a extender.
// Avisos:
// - Codo desplazado: el brazo (hombro -> codo) gira más de 20º respecto a su dirección en reposo, 3 fotogramas
//   seguidos (el codo debe quedarse apuntando arriba, como en el curl).
// - Arqueo del tronco: la inclinación hombro-cadera cambia más de 15º respecto al reposo, 3 fotogramas seguidos.
//   Si no se ve la cadera queda "no evaluado".
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_EXTENSION_TRICEPS en parametros.ts.
import { PARAMETROS_EXTENSION_TRICEPS as P } from './parametros';
import { anguloPuntos, diferenciaDireccion, direccionPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_EXTENSION_TRICEPS: DefinicionEjercicio = {
  id: 'extension-triceps',
  principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
  umbrales: P.conteo,
  textoRecorrido: 'Flexión del codo insuficiente',
  // En reposo (brazo extendido arriba) se guardan la dirección del brazo y la inclinación del tronco.
  referencias: p => ({ brazo: direccionPuntos(p, 'hombro', 'codo'), tronco: inclinacionTronco(p) }),
  reglas: [
    { tipo: 'persistente', id: 'codo', texto: 'Codo desplazado', etiqueta: 'Codo', unidad: '°', extremo: 'max',
      medir: (p, ref) => { const d = direccionPuntos(p, 'hombro', 'codo'); return d === null || ref.brazo === null ? null : diferenciaDireccion(d, ref.brazo); },
      supera: v => v > P.giroMaximoBrazo, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Codo sin referencia', consejo: 'Mantén el codo apuntando arriba', textoBien: 'Codo estable' },
    { tipo: 'persistente', id: 'tronco', texto: 'Arqueo del tronco', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
      medir: (p, ref) => { const t = inclinacionTronco(p); return t === null || ref.tronco === null ? null : Math.abs(t - ref.tronco); },
      supera: v => v > P.cambioMaximoTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco sin seguimiento suficiente (falta la cadera)', consejo: 'No arquees la espalda', textoBien: 'Tronco estable' },
  ],
  textos: { preparar: 'Extiende el brazo por encima de la cabeza', empezar: 'Baja el peso por detrás de la cabeza',
    moviendo: 'Sigue flexionando el codo', objetivo: 'Flexión completa: extiende', perdida: 'Recupera el brazo y extiéndelo arriba' },
};
