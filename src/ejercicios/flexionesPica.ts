// FLEXIONES EN PICA / PIKE PUSH-UP (vista lateral, lado que mira a la cámara). Grupo: empuje.
// Conteo con el ángulo del codo (hombro-codo-muñeca): brazos extendidos = reposo, se baja la cabeza hacia el suelo
// y cuenta al volver a extender.
// Postura para empezar: las muñecas por debajo de los hombros (manos en el suelo); así no cuentan flexiones de
// codo hechas de pie.
// Aviso:
// - Cadera baja: el ángulo hombro-cadera-tobillo supera 140º durante 3 fotogramas seguidos (se pierde la "V" y
//   pasa a ser una flexión normal). Sin cadera o tobillo queda "no evaluado".
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_FLEXIONES_PICA en parametros.ts.
import { PARAMETROS_FLEXIONES_PICA as P } from './parametros';
import { anguloPuntos, opcional, puntosValidos } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_FLEXIONES_PICA: DefinicionEjercicio = {
  id: 'flexiones-pica',
  principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
  umbrales: P.conteo,
  textoRecorrido: 'Bajada insuficiente',
  // En la imagen la y crece hacia abajo: muñeca.y > hombro.y significa manos por debajo de los hombros.
  postura: { cumple: p => puntosValidos(p, 'hombro', 'muneca') && p.muneca!.y > p.hombro!.y,
    texto: 'Apoya las manos en el suelo con la cadera alta' },
  reglas: [
    { tipo: 'persistente', id: 'cadera', texto: 'Cadera baja', etiqueta: 'Cadera', unidad: '°', extremo: 'max',
      medir: p => opcional(anguloPuntos(p, 'hombro', 'cadera', 'tobillo')),
      supera: v => v > P.anguloMaximoCadera, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Cadera sin seguimiento suficiente (falta cadera o tobillo)', consejo: 'Sube la cadera: forma una V', textoBien: 'Cadera alta' },
  ],
  textos: { preparar: 'Ponte en V con los brazos extendidos', empezar: 'Baja la cabeza hacia el suelo',
    moviendo: 'Sigue bajando', objetivo: 'Bajada suficiente: empuja arriba', perdida: 'Recupera el brazo y extiende los codos' },
};
