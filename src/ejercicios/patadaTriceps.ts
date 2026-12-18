// PATADA DE TRÍCEPS / KICKBACK (vista lateral, tronco inclinado hacia delante). Grupo: empuje.
// Conteo con el ángulo del codo (hombro-codo-muñeca), que aquí SUBE: el brazo queda pegado al tronco con el codo
// flexionado (reposo), se extiende el antebrazo hacia atrás y cuenta al volver a flexionar.
// Avisos:
// - Codo desplazado: el brazo (hombro -> codo) gira más de 20º respecto al reposo, 3 fotogramas seguidos
//   (solo debe moverse el antebrazo).
// - Tronco poco inclinado: la inclinación hombro-cadera respecto a la vertical baja de 30º durante 3 fotogramas
//   seguidos (el ejercicio se hace con el tronco inclinado). Sin cadera queda "no evaluado".
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_PATADA_TRICEPS en parametros.ts.
import { PARAMETROS_PATADA_TRICEPS as P } from './parametros';
import { anguloPuntos, diferenciaDireccion, direccionPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_PATADA_TRICEPS: DefinicionEjercicio = {
  id: 'patada-triceps',
  principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'sube', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
  umbrales: P.conteo,
  textoRecorrido: 'Extensión del codo insuficiente',
  referencias: p => ({ brazo: direccionPuntos(p, 'hombro', 'codo') }),
  reglas: [
    { tipo: 'persistente', id: 'codo', texto: 'Codo desplazado', etiqueta: 'Codo', unidad: '°', extremo: 'max',
      medir: (p, ref) => { const d = direccionPuntos(p, 'hombro', 'codo'); return d === null || ref.brazo === null ? null : diferenciaDireccion(d, ref.brazo); },
      supera: v => v > P.giroMaximoBrazo, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Codo sin referencia', consejo: 'Mantén el brazo pegado al tronco', textoBien: 'Codo estable' },
    { tipo: 'persistente', id: 'tronco', texto: 'Tronco poco inclinado', etiqueta: 'Tronco', unidad: '°', extremo: 'min',
      medir: p => inclinacionTronco(p),
      supera: v => v < P.inclinacionMinimaTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco sin seguimiento suficiente (falta la cadera)', consejo: 'Inclina más el tronco hacia delante', textoBien: 'Tronco inclinado' },
  ],
  textos: { preparar: 'Inclina el tronco y flexiona el codo con el brazo pegado al cuerpo', empezar: 'Extiende el antebrazo hacia atrás',
    moviendo: 'Sigue extendiendo', objetivo: 'Extensión completa: vuelve con control', perdida: 'Recupera el brazo y vuelve a flexionar el codo' },
};
