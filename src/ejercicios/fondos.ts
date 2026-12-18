// FONDOS EN PARALELAS (vista lateral, lado que mira a la cámara). Grupo: empuje.
// Conteo con el ángulo del codo (hombro-codo-muñeca): brazos extendidos arriba = reposo, se baja hasta unos 90º
// y cuenta al volver a extender.
// Aviso:
// - Tronco muy inclinado: la inclinación hombro-cadera respecto a la vertical supera 45º durante 3 fotogramas
//   seguidos (una inclinación moderada es normal y carga más el pecho). Sin cadera queda "no evaluado".
// Limitación: no se comprueba la postura previa (de lado, un fondo y una flexión de codos de pie se parecen),
// así que el análisis supone que la persona está en las paralelas.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_FONDOS en parametros.ts.
import { PARAMETROS_FONDOS as P } from './parametros';
import { anguloPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_FONDOS: DefinicionEjercicio = {
  id: 'fondos',
  principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
  umbrales: P.conteo,
  textoRecorrido: 'Bajada insuficiente',
  reglas: [
    { tipo: 'persistente', id: 'tronco', texto: 'Tronco muy inclinado', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
      medir: p => inclinacionTronco(p),
      supera: v => v > P.inclinacionMaximaTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco sin seguimiento suficiente (falta la cadera)', consejo: 'Mantén el tronco más vertical', textoBien: 'Inclinación correcta' },
  ],
  textos: { preparar: 'Sujétate en las paralelas con los brazos extendidos', empezar: 'Baja flexionando los codos',
    moviendo: 'Sigue bajando', objetivo: 'Bajada suficiente: sube', perdida: 'Recupera el brazo y extiende los codos' },
};
