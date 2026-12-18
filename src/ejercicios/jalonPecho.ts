// JALÓN AL PECHO (vista frontal, los dos brazos, sentado en la máquina de poleas). Grupo: tirón.
// Conteo con la media de los dos ángulos del codo, como en las dominadas: brazos extendidos arriba = reposo, se
// baja la barra hacia el pecho y cuenta al volver a extender.
// Postura para empezar: muñecas por encima de los hombros (sujetando la barra arriba).
// Aviso:
// - Tirón asimétrico: los dos codos difieren más de 15º en al menos el 20 % de los fotogramas.
// No se mide si el tronco se echa atrás: de frente ese movimiento va hacia la cámara y no se ve en 2D.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_JALON_PECHO en parametros.ts.
import { PARAMETROS_JALON_PECHO as P } from './parametros';
import { codoDerecho, codoIzquierdo, yMedia } from './dominadas';
import type { DefinicionEjercicio } from './motorEjercicio';

export const DEFINICION_JALON_PECHO: DefinicionEjercicio = {
  id: 'jalon-pecho',
  principal: { etiqueta: 'Ángulo medio de los codos', unidad: '°', sentido: 'baja',
    medir: p => (codoIzquierdo(p) + codoDerecho(p)) / 2 },
  umbrales: P.conteo,
  textoRecorrido: 'Recorrido corto',
  postura: { cumple: p => yMedia(p, 'munecaIzquierda', 'munecaDerecha') < yMedia(p, 'hombroIzquierdo', 'hombroDerecho'),
    texto: 'Sujeta la barra arriba con los brazos extendidos' },
  reglas: [
    { tipo: 'porcentaje', id: 'simetria', texto: 'Tirón asimétrico', etiqueta: 'Simetría', unidad: '°', extremo: 'max',
      medir: p => Math.abs(codoIzquierdo(p) - codoDerecho(p)),
      supera: v => v > P.diferenciaMaximaCodos, porcentaje: P.porcentajeAsimetria,
      textoNoEvaluado: 'Simetría no evaluable', consejo: 'Tira con los dos brazos por igual', textoBien: 'Brazos simétricos' },
  ],
  textos: { preparar: 'Sujeta la barra arriba con los brazos extendidos', empezar: 'Baja la barra hacia el pecho',
    moviendo: 'Sigue bajando', objetivo: 'Barra en el pecho: sube con control', perdida: 'Recupera los brazos en la imagen' },
};
