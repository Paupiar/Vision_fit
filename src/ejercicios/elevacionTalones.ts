// ELEVACIÓN DE TALONES / GEMELOS (vista lateral, pie del lado elegido). Grupo: piernas.
// Conteo con el ángulo del pie (línea talón-punta respecto a la horizontal, la misma medida que usa la sentadilla
// para el talón levantado): pie plano = reposo, se sube de puntillas y cuenta al volver a apoyar el talón.
// Si el pie sale muy escorzado (no está de lado), no hay medida fiable y no se cuenta.
// Aviso:
// - Rodillas flexionadas: el ángulo de la rodilla baja de 160º durante 3 fotogramas seguidos (se rebota con las
//   piernas en vez de subir con los gemelos). Si no se ve la cadera, queda "no evaluado".
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_ELEVACION_TALONES en parametros.ts.
import { PARAMETROS_ELEVACION_TALONES as P } from './parametros';
import { anguloPuntos, opcional, puntosValidos } from './motorEjercicio';
import type { DefinicionEjercicio, PuntosEjercicio } from './motorEjercicio';
import { calcularAnguloPie } from './sentadilla';

// Ángulo del pie en grados; NaN si falta algún punto o el pie no se ve de lado.
function anguloPie(p: PuntosEjercicio): number {
  if (!puntosValidos(p, 'rodilla', 'tobillo', 'talon', 'puntaPie')) return NaN;
  return calcularAnguloPie(p.talon!, p.puntaPie!, p.rodilla!, p.tobillo!) ?? NaN;
}

export const DEFINICION_ELEVACION_TALONES: DefinicionEjercicio = {
  id: 'elevacion-talones',
  principal: { etiqueta: 'Elevación del talón', unidad: '°', sentido: 'sube', medir: anguloPie },
  umbrales: P.conteo,
  textoRecorrido: 'Elevación insuficiente',
  reglas: [
    { tipo: 'persistente', id: 'rodilla', texto: 'Rodillas flexionadas', etiqueta: 'Rodilla', unidad: '°', extremo: 'min',
      medir: p => opcional(anguloPuntos(p, 'cadera', 'rodilla', 'tobillo')),
      supera: v => v < P.anguloMinimoRodilla, frames: P.framesErrorConsecutivos,
      textoNoEvaluado: 'Rodilla no evaluable (cadera no visible)', consejo: 'Mantén las piernas estiradas', textoBien: 'Piernas estiradas' },
  ],
  textos: { preparar: 'Ponte de pie con los pies apoyados', empezar: 'Sube de puntillas',
    moviendo: 'Sigue subiendo', objetivo: 'Arriba: baja el talón con control', perdida: 'Recupera el pie en la imagen (de lado)' },
};
