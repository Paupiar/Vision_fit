// DOMINADAS (vista frontal, los dos brazos). Grupo: tirón.
// Conteo con la media de los dos ángulos del codo (hombro-codo-muñeca): colgado con los brazos extendidos =
// reposo, se sube flexionando los codos y cuenta al volver a colgar.
// Postura para empezar: colgado, es decir, las muñecas por encima de los hombros (si no, no está en la barra).
// Avisos:
// - Barbilla por debajo de la barra: en todo el intento la nariz no llega a la altura de las muñecas (la barra).
//   Se mide (y media de muñecas - y nariz) / anchura de hombros; >= 0 indica que la nariz pasó la barra.
//   Si no se ve la nariz, queda "no evaluado".
// - Subida asimétrica: los dos codos difieren más de 15º en al menos el 20 % de los fotogramas (como en el press).
// No se mide el balanceo ("kipping"): de frente el cuerpo se mueve hacia la cámara y no se ve en 2D.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_DOMINADAS en parametros.ts.
import { PARAMETROS_DOMINADAS as P } from './parametros';
import { anguloPuntos, puntosValidos } from './motorEjercicio';
import type { DefinicionEjercicio, PuntosEjercicio } from './motorEjercicio';

// Ángulos de los dos codos (NaN si falta algún punto). También los usa el jalón al pecho.
export const codoIzquierdo = (p: PuntosEjercicio) => anguloPuntos(p, 'hombroIzquierdo', 'codoIzquierdo', 'munecaIzquierda');
export const codoDerecho = (p: PuntosEjercicio) => anguloPuntos(p, 'hombroDerecho', 'codoDerecho', 'munecaDerecha');

// Altura media de muñecas y hombros en la imagen (y crece hacia abajo).
export const yMedia = (p: PuntosEjercicio, a: string, b: string) => (p[a]!.y + p[b]!.y) / 2;

// Nariz respecto a la barra, normalizada por la anchura de hombros; null si falta algún punto.
function barbillaSobreBarra(p: PuntosEjercicio): number | null {
  if (!puntosValidos(p, 'nariz', 'munecaIzquierda', 'munecaDerecha', 'hombroIzquierdo', 'hombroDerecho')) return null;
  const ancho = Math.abs(p.hombroIzquierdo!.x - p.hombroDerecho!.x);
  if (ancho < 1e-6) return null;
  return (yMedia(p, 'munecaIzquierda', 'munecaDerecha') - p.nariz!.y) / ancho;
}

export const DEFINICION_DOMINADAS: DefinicionEjercicio = {
  id: 'dominadas',
  principal: { etiqueta: 'Ángulo medio de los codos', unidad: '°', sentido: 'baja',
    medir: p => (codoIzquierdo(p) + codoDerecho(p)) / 2 },
  umbrales: P.conteo,
  textoRecorrido: 'Recorrido corto',
  // Colgado de la barra: muñecas por encima de los hombros.
  postura: { cumple: p => yMedia(p, 'munecaIzquierda', 'munecaDerecha') < yMedia(p, 'hombroIzquierdo', 'hombroDerecho'),
    texto: 'Cuélgate de la barra con los brazos extendidos' },
  reglas: [
    { tipo: 'alcance', id: 'barbilla', texto: 'Barbilla por debajo de la barra', etiqueta: 'Barbilla', unidad: '', extremo: 'max',
      medir: barbillaSobreBarra, cumple: v => v >= P.alturaMinimaBarbilla,
      textoNoEvaluado: 'Barbilla no visible', consejo: 'Sube hasta pasar la barbilla por encima de la barra', textoBien: 'Barbilla sobre la barra' },
    { tipo: 'porcentaje', id: 'simetria', texto: 'Subida asimétrica', etiqueta: 'Simetría', unidad: '°', extremo: 'max',
      medir: p => Math.abs(codoIzquierdo(p) - codoDerecho(p)),
      supera: v => v > P.diferenciaMaximaCodos, porcentaje: P.porcentajeAsimetria,
      textoNoEvaluado: 'Simetría no evaluable', consejo: 'Tira con los dos brazos por igual', textoBien: 'Brazos simétricos' },
  ],
  textos: { preparar: 'Cuélgate con los brazos extendidos', empezar: 'Tira hacia arriba',
    moviendo: 'Sigue subiendo', objetivo: 'Arriba: baja con control hasta extender', perdida: 'Recupera los brazos en la imagen' },
};
