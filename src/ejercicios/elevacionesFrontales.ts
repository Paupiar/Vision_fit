// ELEVACIONES FRONTALES (vista lateral, lado que mira a la cámara). Grupo: empuje.
// Conteo con el ángulo cadera-hombro-codo (0º = brazo pegado al cuerpo, 90º = brazo horizontal hacia delante):
// se sube el brazo por delante hasta la altura del hombro y cuenta al volver abajo. De lado, el brazo se mueve en
// el plano de la imagen (de frente se vería acortado).
// Avisos:
// - Subir por encima del hombro: el ángulo supera 105º durante 3 fotogramas seguidos.
// - Balanceo del tronco: la inclinación hombro-cadera cambia más de 15º respecto al reposo, 3 fotogramas seguidos
//   (impulso con el cuerpo).
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_ELEVACIONES_FRONTALES en parametros.ts.
import { PARAMETROS_ELEVACIONES_FRONTALES as P } from './parametros';
import { anguloPuntos, inclinacionTronco, opcional } from './motorEjercicio';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_ELEVACIONES_FRONTALES: DefinicionEjercicio = {
  id: 'elevaciones-frontales',
  principal: { etiqueta: 'Altura del brazo', unidad: '°', sentido: 'sube', medir: p => anguloPuntos(p, 'cadera', 'hombro', 'codo') },
  umbrales: P.conteo,
  textoRecorrido: 'Elevación insuficiente',
  referencias: p => ({ tronco: inclinacionTronco(p) }),
  reglas: [
    { tipo: 'persistente', id: 'altura', texto: 'Subir por encima del hombro', etiqueta: 'Altura', unidad: '°', extremo: 'max',
      medir: p => opcional(anguloPuntos(p, 'cadera', 'hombro', 'codo')),
      supera: v => v > P.alturaMaxima, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Altura sin seguimiento suficiente', consejo: 'No subas por encima del hombro', textoBien: 'Altura correcta' },
    { tipo: 'persistente', id: 'tronco', texto: 'Balanceo del tronco', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
      medir: (p, ref) => { const t = inclinacionTronco(p); return t === null || ref.tronco === null ? null : Math.abs(t - ref.tronco); },
      supera: v => v > P.cambioMaximoTronco, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Tronco sin referencia', consejo: 'No te impulses con el cuerpo', textoBien: 'Tronco estable' },
  ],
  textos: { preparar: 'Baja el brazo junto al cuerpo', empezar: 'Sube el brazo por delante hasta el hombro',
    moviendo: 'Sigue subiendo', objetivo: 'Altura del hombro alcanzada: baja con control', perdida: 'Recupera el brazo y bájalo junto al cuerpo' },
};
