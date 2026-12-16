// ANÁLISIS DE LA ZANCADA (vista lateral, pierna delantera hacia la cámara).
// Cada fotograma recibe hombro, cadera, rodilla y tobillo de la pierna delantera. El ángulo de la rodilla
// (cadera-rodilla-tobillo) mueve una máquina de estados que cuenta la repetición al volver arriba. A la vez vigila
// dos avisos: profundidad insuficiente (la rodilla no llegó a 100º) e inclinación del tronco (misma medida que la
// sentadilla: línea hombro-cadera respecto a la vertical).
// TODOS LOS UMBRALES SON PROVISIONALES (a calibrar): están en PARAMETROS_ZANCADA de parametros.ts.
import { PARAMETROS_ZANCADA as P } from './parametros';
import { angulo, depurarIntento, errorPrincipal, puntoValido } from './registro';
import type { PuntoAnalisis, RegistroIntento } from './registro';
// Se reutiliza tal cual la medida del tronco de la sentadilla (sin modificarla).
import { calcularInclinacionTronco } from './sentadilla';
export { calcularInclinacionTronco };

// Tipos: punto, configuración y fases ('arriba' = de pie, 'bajando' = intento en curso, 'abajo' = profundidad suficiente).
export type PuntoZancada = PuntoAnalisis;
export type ConfiguracionZancada = typeof P;
export type FaseZancada = 'arriba' | 'bajando' | 'abajo';

// Textos de los avisos.
export const FALLO_PROFUNDIDAD_ZANCADA = 'Profundidad insuficiente';
export const FALLO_TRONCO_ZANCADA = 'Inclinación del tronco';
const NO_EVALUADO_TRONCO = 'Tronco sin seguimiento suficiente (falta el hombro)';

// Lo que se guarda de cada intento terminado (aparece en el historial).
export interface ResultadoRepeticionZancada extends RegistroIntento {
  numero: number; anguloMinimo: number; inclinacionTroncoMaxima: number | null;
  errorProfundidad: boolean; errorTronco: boolean; resultado: string;
}
// ESTADO DE LA ZANCADA entre fotogramas: fase, contador, preparado, datos del intento actual e historial.
export interface EstadoZancada {
  fase: FaseZancada; repeticiones: number; preparado: boolean; activo: boolean;
  anguloMinimo: number; framesMovimiento: number;
  framesTronco: number; errorTronco: boolean; inclinacionTroncoMaxima: number | null; troncoNoEvaluado: boolean;
  historial: ResultadoRepeticionZancada[]; ultimoMensaje: string;
}
// Lo que devuelve el análisis de UN fotograma.
export interface ResultadoFrameZancada {
  anguloRodilla: number; inclinacionTronco: number | null; fase: FaseZancada; repeticiones: number;
  cambioFase: boolean; repeticionSumada: boolean; intentoFinalizado: boolean;
  feedbackMovimiento: string; feedbackTronco: string; historial: ResultadoRepeticionZancada[];
}
// Resumen de la serie.
export interface ResumenSesionZancada {
  total: number; correctas: number; porcentajeCorrectas: number; completas: number; incompletas: number;
  noEvaluadas: number; profundidadInsuficiente: number; inclinacionTronco: number; errorMasFrecuente: string;
}

// Estado inicial: de pie, sin preparar.
export function crearEstadoZancada(): EstadoZancada {
  return { fase: 'arriba', repeticiones: 0, preparado: false, activo: false, anguloMinimo: 180, framesMovimiento: 0,
    framesTronco: 0, errorTronco: false, inclinacionTroncoMaxima: null, troncoNoEvaluado: false,
    historial: [], ultimoMensaje: '' };
}
// Pone a cero lo del intento actual (no el contador ni el historial).
function limpiarIntento(e: EstadoZancada) {
  e.activo = false; e.fase = 'arriba'; e.anguloMinimo = 180; e.framesMovimiento = 0;
  e.framesTronco = 0; e.errorTronco = false; e.inclinacionTroncoMaxima = null; e.troncoNoEvaluado = false;
}
// Interrumpe la zancada (por ejemplo, si se pierde la rodilla): descarta el intento y obliga a volver de pie.
export function interrumpirZancada(e: EstadoZancada) {
  limpiarIntento(e); e.preparado = false; e.ultimoMensaje = '';
}

// Mensaje de ayuda en directo según la fase.
function feedbackMovimiento(fase: FaseZancada, a: number, preparado: boolean): string {
  if (!preparado) return 'Ponte de pie con la pierna delantera extendida';
  if (fase === 'abajo') return 'Profundidad alcanzada: sube';
  if (fase === 'bajando') return a <= P.abajo + 15 ? 'Casi, baja un poco más' : 'Sigue bajando';
  return 'Baja flexionando la rodilla delantera';
}

// CIERRA UN INTENTO al volver arriba. Si llegó a 'abajo' suma; si no, queda como intento incompleto con
// "Profundidad insuficiente" y no suma (mismo criterio que flexiones, curl y press).
function cerrarIntento(e: EstadoZancada, c: ConfiguracionZancada): ResultadoRepeticionZancada {
  const recorridoCompleto = e.fase === 'abajo';
  if (recorridoCompleto) e.repeticiones++;
  const errorProfundidad = !recorridoCompleto;
  const errores = [errorProfundidad ? FALLO_PROFUNDIDAD_ZANCADA : '', e.errorTronco ? FALLO_TRONCO_ZANCADA : ''].filter(Boolean);
  const noEvaluados = e.troncoNoEvaluado ? [NO_EVALUADO_TRONCO] : [];
  const numero = e.historial.length + 1;
  const r: ResultadoRepeticionZancada = {
    ejercicio: 'zancada', intento: numero, numero, numeroRepeticion: recorridoCompleto ? e.repeticiones : null,
    recorridoCompleto, evaluacionCompleta: noEvaluados.length === 0, noEvaluados,
    anguloMinimo: e.anguloMinimo, inclinacionTroncoMaxima: e.inclinacionTroncoMaxima,
    errorProfundidad, errorTronco: e.errorTronco,
    condiciones: { anguloMinimo: e.anguloMinimo, limiteProfundidad: c.abajo, arriba: c.arriba,
      inclinacionMaxima: e.inclinacionTroncoMaxima, limiteTronco: c.inclinacionMaxima,
      troncoEvaluado: !e.troncoNoEvaluado, umbralesProvisionales: true },
    resultado: errores.join(' + ') || (noEvaluados.length ? 'Sin errores observados; tronco no evaluado' : 'Correcta') };
  e.historial.push(r); e.ultimoMensaje = r.resultado; depurarIntento(r); limpiarIntento(e);
  return r;
}

// FUNCIÓN PRINCIPAL: se llama en cada fotograma (el hombro puede faltar).
export function analizarZancada(e: EstadoZancada, hombro: PuntoZancada | null, cadera: PuntoZancada,
  rodilla: PuntoZancada, tobillo: PuntoZancada, c: ConfiguracionZancada = P): ResultadoFrameZancada {
  // 1) Ángulo de la rodilla delantera. Si no se puede medir, se interrumpe el intento.
  const a = angulo(cadera, rodilla, tobillo);
  if (!Number.isFinite(a)) {
    interrumpirZancada(e);
    return { anguloRodilla: a, inclinacionTronco: null, fase: e.fase, repeticiones: e.repeticiones, cambioFase: false,
      repeticionSumada: false, intentoFinalizado: false, feedbackMovimiento: 'Recupera la pierna delantera y ponte de pie',
      feedbackTronco: 'No evaluable', historial: e.historial };
  }
  // 2) Inclinación del tronco (null si falta el hombro).
  const faseAntes = e.fase;
  const medida = puntoValido(hombro) ? calcularInclinacionTronco(hombro, cadera) : NaN;
  const inclinacion = Number.isFinite(medida) ? medida : null;
  let repeticionSumada = false, intentoFinalizado = false;
  // 3) PREPARADO: pierna delantera casi extendida (>= 160).
  if (!e.activo && a >= c.arriba) e.preparado = true;
  // 4) EMPIEZA EL INTENTO: preparado y la rodilla baja de 140.
  if (e.preparado && !e.activo && a <= c.inicio) {
    limpiarIntento(e); e.activo = true; e.fase = 'bajando'; e.ultimoMensaje = '';
  }
  // 5) DURANTE EL INTENTO: ángulo mínimo, profundidad y vigilancia del tronco.
  if (e.activo) {
    e.framesMovimiento++;
    e.anguloMinimo = Math.min(e.anguloMinimo, a);
    if (a <= c.abajo && e.fase === 'bajando') e.fase = 'abajo';
    if (inclinacion === null) {
      // Sin hombro en este fotograma: el tronco queda "no evaluado" para todo el intento.
      e.troncoNoEvaluado = true; e.framesTronco = 0;
    } else {
      e.inclinacionTroncoMaxima = Math.max(e.inclinacionTroncoMaxima ?? 0, inclinacion);
      // Persistencia: el aviso solo salta si supera 30º durante 3 fotogramas seguidos.
      e.framesTronco = inclinacion > c.inclinacionMaxima ? e.framesTronco + 1 : 0;
      e.errorTronco ||= e.framesTronco >= c.framesErrorConsecutivos;
    }
    // 6) VUELVE ARRIBA (>= 160): se cierra el intento (o se descarta como ruido si apenas hubo movimiento).
    if (a >= c.arriba) {
      if (e.fase === 'abajo' || (c.arriba - e.anguloMinimo >= c.excursionMinima && e.framesMovimiento >= c.framesMovimientoMinimos)) {
        const r = cerrarIntento(e, c); repeticionSumada = r.recorridoCompleto; intentoFinalizado = true;
      } else {
        limpiarIntento(e);
      }
    }
  }
  return { anguloRodilla: a, inclinacionTronco: inclinacion, fase: e.fase, repeticiones: e.repeticiones,
    cambioFase: faseAntes !== e.fase, repeticionSumada, intentoFinalizado,
    feedbackMovimiento: e.ultimoMensaje || feedbackMovimiento(e.fase, a, e.preparado),
    feedbackTronco: inclinacion === null ? 'Muestra el hombro para analizar el tronco'
      : inclinacion > c.inclinacionMaxima ? 'Mantén el tronco más vertical' : 'Tronco vertical',
    historial: e.historial };
}

// RESUMEN DE LA SERIE.
export function calcularResumenSesionZancada(historial: ResultadoRepeticionZancada[]): ResumenSesionZancada {
  const total = historial.length;
  const correctas = historial.filter(r => r.recorridoCompleto && r.evaluacionCompleta && !r.errorProfundidad && !r.errorTronco).length;
  const profundidadInsuficiente = historial.filter(r => r.errorProfundidad).length;
  const inclinacionTronco = historial.filter(r => r.errorTronco).length;
  return { total, correctas, porcentajeCorrectas: total ? correctas / total * 100 : 0,
    completas: historial.filter(r => r.recorridoCompleto).length, incompletas: historial.filter(r => !r.recorridoCompleto).length,
    noEvaluadas: historial.filter(r => !r.evaluacionCompleta).length, profundidadInsuficiente, inclinacionTronco,
    errorMasFrecuente: errorPrincipal([[FALLO_PROFUNDIDAD_ZANCADA, profundidadInsuficiente], [FALLO_TRONCO_ZANCADA, inclinacionTronco]]) };
}
