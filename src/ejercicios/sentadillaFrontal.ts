// ANÁLISIS DE LA SENTADILLA EN VISTA FRONTAL (ejercicio separado: la sentadilla lateral de sentadilla.ts no cambia).
// Cada fotograma recibe cadera, rodilla y tobillo de los dos lados.
// - CONTEO: de frente el ángulo de la rodilla apenas cambia en 2D (el muslo se acerca a la cámara), así que se usa
//   la altura relativa de la cadera: (y rodilla - y cadera) / longitud de la tibia, media de los dos lados
//   (~1 de pie, ~0 con el muslo paralelo). La repetición cuenta al volver de pie.
// - AVISO "Rodillas hacia dentro (valgo)": distancia horizontal entre rodillas / distancia horizontal entre tobillos
//   por debajo de 0,8 durante 3 fotogramas seguidos. Si los tobillos están demasiado juntos, queda "no evaluado".
// TODOS LOS UMBRALES SON PROVISIONALES (a calibrar): están en PARAMETROS_SENTADILLA_FRONTAL de parametros.ts.
import { PARAMETROS_SENTADILLA_FRONTAL as P } from './parametros';
import { depurarIntento, distancia, errorPrincipal, puntoValido } from './registro';
import type { PuntoAnalisis, RegistroIntento } from './registro';

// Tipos: punto, configuración y fases ('arriba' = de pie, 'bajando' = intento en curso, 'abajo' = profundidad suficiente).
export type PuntoSentadillaFrontal = PuntoAnalisis;
export type ConfiguracionSentadillaFrontal = typeof P;
export type FaseSentadillaFrontal = 'arriba' | 'bajando' | 'abajo';

// Textos de los avisos.
export const FALLO_VALGO = 'Rodillas hacia dentro (valgo)';
export const FALLO_PROFUNDIDAD_FRONTAL = 'Profundidad insuficiente';
const NO_EVALUADO_VALGO = 'Valgo sin medida fiable (tobillos demasiado juntos)';

// Lo que se guarda de cada intento terminado.
export interface ResultadoRepeticionSentadillaFrontal extends RegistroIntento {
  numero: number; alturaMinima: number; ratioRodillasMinimo: number | null;
  errorValgo: boolean; errorProfundidad: boolean; resultado: string;
}
// ESTADO entre fotogramas.
export interface EstadoSentadillaFrontal {
  fase: FaseSentadillaFrontal; repeticiones: number; preparado: boolean; activo: boolean;
  alturaMinima: number; framesMovimiento: number;
  framesValgo: number; errorValgo: boolean; ratioRodillasMinimo: number | null; valgoNoEvaluado: boolean;
  historial: ResultadoRepeticionSentadillaFrontal[]; ultimoMensaje: string;
}
// Lo que devuelve el análisis de UN fotograma.
export interface ResultadoFrameSentadillaFrontal {
  alturaRelativa: number; ratioRodillas: number | null; fase: FaseSentadillaFrontal; repeticiones: number;
  cambioFase: boolean; repeticionSumada: boolean; intentoFinalizado: boolean;
  feedbackMovimiento: string; feedbackValgo: string; historial: ResultadoRepeticionSentadillaFrontal[];
}
// Resumen de la serie.
export interface ResumenSesionSentadillaFrontal {
  total: number; correctas: number; porcentajeCorrectas: number; completas: number; incompletas: number;
  noEvaluadas: number; valgo: number; profundidadInsuficiente: number; errorMasFrecuente: string;
}

// Estado inicial: de pie, sin preparar.
export function crearEstadoSentadillaFrontal(): EstadoSentadillaFrontal {
  return { fase: 'arriba', repeticiones: 0, preparado: false, activo: false, alturaMinima: 1, framesMovimiento: 0,
    framesValgo: 0, errorValgo: false, ratioRodillasMinimo: null, valgoNoEvaluado: false, historial: [], ultimoMensaje: '' };
}
// Pone a cero lo del intento actual.
function limpiarIntento(e: EstadoSentadillaFrontal) {
  e.activo = false; e.fase = 'arriba'; e.alturaMinima = 1; e.framesMovimiento = 0;
  e.framesValgo = 0; e.errorValgo = false; e.ratioRodillasMinimo = null; e.valgoNoEvaluado = false;
}
// Interrumpe (por ejemplo, si se pierde una rodilla): descarta el intento y obliga a volver de pie.
export function interrumpirSentadillaFrontal(e: EstadoSentadillaFrontal) {
  limpiarIntento(e); e.preparado = false; e.ultimoMensaje = '';
}

// ALTURA RELATIVA DE LA CADERA de una pierna: cuánto está la cadera por encima de la rodilla, medido en tibias.
// (En la imagen la y crece hacia abajo, por eso es rodilla.y - cadera.y.) NaN si la tibia mide casi cero.
export function alturaRelativaCadera(cadera: PuntoSentadillaFrontal, rodilla: PuntoSentadillaFrontal, tobillo: PuntoSentadillaFrontal): number {
  const tibia = distancia(rodilla, tobillo);
  return tibia > 1e-6 ? (rodilla.y - cadera.y) / tibia : NaN;
}
// RATIO DE RODILLAS para el valgo: separación horizontal de rodillas / separación horizontal de tobillos.
// null si los tobillos están más juntos que el 50 % del ancho de caderas (la división no sería fiable).
export function ratioRodillas(ci: PuntoSentadillaFrontal, ri: PuntoSentadillaFrontal, ti: PuntoSentadillaFrontal,
  cd: PuntoSentadillaFrontal, rd: PuntoSentadillaFrontal, td: PuntoSentadillaFrontal, c: ConfiguracionSentadillaFrontal = P): number | null {
  const anchoCaderas = Math.abs(ci.x - cd.x), separacionTobillos = Math.abs(ti.x - td.x);
  if (anchoCaderas <= 1e-6 || separacionTobillos < c.separacionMinimaTobillos * anchoCaderas) return null;
  return Math.abs(ri.x - rd.x) / separacionTobillos;
}

// Mensaje de ayuda en directo según la fase.
function feedbackMovimiento(fase: FaseSentadillaFrontal, preparado: boolean): string {
  if (!preparado) return 'Ponte de pie de frente a la cámara';
  if (fase === 'abajo') return 'Profundidad alcanzada: sube';
  if (fase === 'bajando') return 'Sigue bajando';
  return 'Empieza a bajar';
}

// CIERRA UN INTENTO al volver de pie (mismo criterio que flexiones y zancada).
function cerrarIntento(e: EstadoSentadillaFrontal, c: ConfiguracionSentadillaFrontal): ResultadoRepeticionSentadillaFrontal {
  const recorridoCompleto = e.fase === 'abajo';
  if (recorridoCompleto) e.repeticiones++;
  const errorProfundidad = !recorridoCompleto;
  const errores = [e.errorValgo ? FALLO_VALGO : '', errorProfundidad ? FALLO_PROFUNDIDAD_FRONTAL : ''].filter(Boolean);
  const noEvaluados = e.valgoNoEvaluado ? [NO_EVALUADO_VALGO] : [];
  const numero = e.historial.length + 1;
  const r: ResultadoRepeticionSentadillaFrontal = {
    ejercicio: 'sentadilla-frontal', intento: numero, numero, numeroRepeticion: recorridoCompleto ? e.repeticiones : null,
    recorridoCompleto, evaluacionCompleta: noEvaluados.length === 0, noEvaluados,
    alturaMinima: e.alturaMinima, ratioRodillasMinimo: e.ratioRodillasMinimo, errorValgo: e.errorValgo, errorProfundidad,
    condiciones: { alturaMinima: e.alturaMinima, limiteProfundidad: c.abajo, arriba: c.arriba,
      ratioRodillasMinimo: e.ratioRodillasMinimo, limiteValgo: c.ratioMinimoRodillas,
      valgoEvaluado: !e.valgoNoEvaluado, umbralesProvisionales: true },
    resultado: errores.join(' + ') || (noEvaluados.length ? 'Sin errores observados; valgo no evaluado' : 'Correcta') };
  e.historial.push(r); e.ultimoMensaje = r.resultado; depurarIntento(r); limpiarIntento(e);
  return r;
}

// FUNCIÓN PRINCIPAL: cadera, rodilla y tobillo izquierdos (ci, ri, ti) y derechos (cd, rd, td).
export function analizarSentadillaFrontal(e: EstadoSentadillaFrontal,
  ci: PuntoSentadillaFrontal, ri: PuntoSentadillaFrontal, ti: PuntoSentadillaFrontal,
  cd: PuntoSentadillaFrontal, rd: PuntoSentadillaFrontal, td: PuntoSentadillaFrontal,
  c: ConfiguracionSentadillaFrontal = P): ResultadoFrameSentadillaFrontal {
  // 1) Altura relativa media de la cadera. Si falta algún punto o no se puede medir, se interrumpe.
  const h = [ci, ri, ti, cd, rd, td].every(puntoValido)
    ? (alturaRelativaCadera(ci, ri, ti) + alturaRelativaCadera(cd, rd, td)) / 2 : NaN;
  if (!Number.isFinite(h)) {
    interrumpirSentadillaFrontal(e);
    return { alturaRelativa: h, ratioRodillas: null, fase: e.fase, repeticiones: e.repeticiones, cambioFase: false,
      repeticionSumada: false, intentoFinalizado: false, feedbackMovimiento: 'Recupera las dos piernas y ponte de pie',
      feedbackValgo: 'No evaluable', historial: e.historial };
  }
  // 2) Ratio de rodillas para el valgo (null si los tobillos están demasiado juntos).
  const faseAntes = e.fase;
  const ratio = ratioRodillas(ci, ri, ti, cd, rd, td, c);
  let repeticionSumada = false, intentoFinalizado = false;
  // 3) PREPARADO: de pie (altura >= 0,8).
  if (!e.activo && h >= c.arriba) e.preparado = true;
  // 4) EMPIEZA EL INTENTO: preparado y la cadera baja de 0,7.
  if (e.preparado && !e.activo && h <= c.inicio) {
    limpiarIntento(e); e.activo = true; e.fase = 'bajando'; e.ultimoMensaje = '';
  }
  // 5) DURANTE EL INTENTO: altura mínima, profundidad y vigilancia del valgo.
  if (e.activo) {
    e.framesMovimiento++;
    e.alturaMinima = Math.min(e.alturaMinima, h);
    if (h <= c.abajo && e.fase === 'bajando') e.fase = 'abajo';
    if (ratio === null) {
      e.valgoNoEvaluado = true; e.framesValgo = 0;
    } else {
      e.ratioRodillasMinimo = Math.min(e.ratioRodillasMinimo ?? Infinity, ratio);
      // Persistencia: el aviso solo salta si el ratio está por debajo de 0,8 durante 3 fotogramas seguidos.
      e.framesValgo = ratio < c.ratioMinimoRodillas ? e.framesValgo + 1 : 0;
      e.errorValgo ||= e.framesValgo >= c.framesErrorConsecutivos;
    }
    // 6) VUELVE DE PIE (>= 0,8): se cierra el intento (o se descarta como ruido si apenas bajó).
    if (h >= c.arriba) {
      if (e.fase === 'abajo' || (c.arriba - e.alturaMinima >= c.excursionMinima && e.framesMovimiento >= c.framesMovimientoMinimos)) {
        const r = cerrarIntento(e, c); repeticionSumada = r.recorridoCompleto; intentoFinalizado = true;
      } else {
        limpiarIntento(e);
      }
    }
  }
  return { alturaRelativa: h, ratioRodillas: ratio, fase: e.fase, repeticiones: e.repeticiones,
    cambioFase: faseAntes !== e.fase, repeticionSumada, intentoFinalizado,
    feedbackMovimiento: e.ultimoMensaje || feedbackMovimiento(e.fase, e.preparado),
    feedbackValgo: ratio === null ? 'Separa los pies al ancho de las caderas'
      : ratio < c.ratioMinimoRodillas ? 'Empuja las rodillas hacia fuera' : 'Rodillas alineadas con los pies',
    historial: e.historial };
}

// RESUMEN DE LA SERIE.
export function calcularResumenSesionSentadillaFrontal(historial: ResultadoRepeticionSentadillaFrontal[]): ResumenSesionSentadillaFrontal {
  const total = historial.length;
  const correctas = historial.filter(r => r.recorridoCompleto && r.evaluacionCompleta && !r.errorValgo).length;
  const valgo = historial.filter(r => r.errorValgo).length;
  const profundidadInsuficiente = historial.filter(r => r.errorProfundidad).length;
  return { total, correctas, porcentajeCorrectas: total ? correctas / total * 100 : 0,
    completas: total - profundidadInsuficiente, incompletas: profundidadInsuficiente,
    noEvaluadas: historial.filter(r => !r.evaluacionCompleta).length, valgo, profundidadInsuficiente,
    errorMasFrecuente: errorPrincipal([[FALLO_VALGO, valgo], [FALLO_PROFUNDIDAD_FRONTAL, profundidadInsuficiente]]) };
}
