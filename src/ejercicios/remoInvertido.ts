// REMO INVERTIDO (vista lateral, cuerpo inclinado bajo una barra baja o anillas). Grupo: tirón.
// Conteo con el ángulo del codo (hombro-codo-muñeca): brazos extendidos = reposo, se acerca el pecho a la barra
// (codo flexionado) y cuenta al volver a extender.
// Postura para empezar: tronco inclinado al menos 30º respecto a la vertical (si no, está de pie).
// Aviso:
// - Cadera caída: hombro-cadera-tobillo se aleja más de 20º de la línea recta durante 3 fotogramas seguidos.
//   Si no se ve el tobillo, queda "no evaluado".
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_REMO_INVERTIDO en parametros.ts.
import { PARAMETROS_REMO_INVERTIDO as P } from './parametros';
import { anguloPuntos, inclinacionTronco, opcional } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_REMO_INVERTIDO: DefinicionEjercicio = {
  id: 'remo-invertido',
  principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
  umbrales: P.conteo,
  textoRecorrido: 'Recorrido corto',
  postura: { cumple: p => (inclinacionTronco(p) ?? 0) >= P.inclinacionMinimaTronco, texto: 'Inclina el cuerpo bajo la barra' },
  reglas: [
    // Desviación de la línea hombro-cadera-tobillo respecto a 180º (cuerpo recto).
    { tipo: 'persistente', id: 'cadera', texto: 'Cadera caída', etiqueta: 'Cadera', unidad: '°', extremo: 'max',
      medir: p => { const a = opcional(anguloPuntos(p, 'hombro', 'cadera', 'tobillo')); return a === null ? null : 180 - a; },
      supera: v => v > P.desviacionMaximaCadera, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Cadera no evaluable (tobillo no visible)', consejo: 'Mantén el cuerpo recto, sube la cadera', textoBien: 'Cuerpo recto' },
  ],
  textos: { preparar: 'Cuélgate bajo la barra con los brazos extendidos', empezar: 'Lleva el pecho a la barra',
    moviendo: 'Sigue tirando', objetivo: 'Pecho cerca de la barra: baja con control', perdida: 'Recupera el brazo en la imagen' },
};
