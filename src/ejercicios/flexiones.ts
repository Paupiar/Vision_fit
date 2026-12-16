// ANÁLISIS DE LAS FLEXIONES (vista lateral, lado que mira a la cámara).
// Cada fotograma recibe hombro, codo, muñeca, cadera y tobillo. El ángulo del codo (hombro-codo-muñeca) mueve una
// máquina de estados que cuenta la repetición al volver arriba. A la vez vigila dos avisos: la cadera caída o
// levantada (ángulo hombro-cadera-tobillo lejos de 180º) y la bajada insuficiente (el codo no llegó a 90º).
// TODOS LOS UMBRALES SON PROVISIONALES (a calibrar): están en PARAMETROS_FLEXIONES de parametros.ts.
import { PARAMETROS_FLEXIONES as P } from './parametros';
import { angulo, depurarIntento, errorPrincipal, puntoValido } from './registro';
import type { PuntoAnalisis, RegistroIntento } from './registro';

// Tipos: un punto, la configuración y las fases ('arriba' = brazos extendidos, 'bajando' = intento en curso
// sin llegar aún a 90º, 'abajo' = bajada suficiente alcanzada).
export type PuntoFlexiones = PuntoAnalisis;
export type ConfiguracionFlexiones = typeof P;
export type FaseFlexiones = 'arriba' | 'bajando' | 'abajo';
export type DireccionCadera = 'caída' | 'levantada' | null;

// Textos de los dos avisos (se usan en el resultado de cada intento y en el resumen).
export const FALLO_CADERA = 'Cadera caída o levantada';
export const FALLO_BAJADA = 'Bajada insuficiente';
const NO_EVALUADA_CADERA = 'Cadera sin seguimiento suficiente (falta cadera o tobillo)';

// Lo que se guarda de cada intento terminado (aparece en el historial).
export interface ResultadoRepeticionFlexiones extends RegistroIntento {
  numero: number; anguloMinimo: number; desviacionCaderaMaxima: number | null; direccionCadera: DireccionCadera;
  errorCadera: boolean; errorBajada: boolean; resultado: string;
}
// ESTADO DE LAS FLEXIONES que se conserva entre fotogramas: fase, contador, si se ha visto la posición de
// plancha con brazos extendidos (preparado), datos del intento actual e historial.
export interface EstadoFlexiones {
  fase: FaseFlexiones; repeticiones: number; preparado: boolean; activo: boolean;
  anguloMinimo: number; framesMovimiento: number;
  framesCadera: number; errorCadera: boolean; desviacionCaderaMaxima: number | null;
  direccionCadera: DireccionCadera; caderaNoEvaluada: boolean;
  historial: ResultadoRepeticionFlexiones[]; ultimoMensaje: string;
}
// Lo que devuelve el análisis de UN fotograma.
export interface ResultadoFrameFlexiones {
  anguloCodo: number; anguloCadera: number | null; enPlancha: boolean; fase: FaseFlexiones; repeticiones: number;
  cambioFase: boolean; repeticionSumada: boolean; intentoFinalizado: boolean;
  feedbackMovimiento: string; feedbackCadera: string; historial: ResultadoRepeticionFlexiones[];
}
// Resumen de la serie que se muestra al final.
export interface ResumenSesionFlexiones {
  total: number; correctas: number; porcentajeCorrectas: number; completas: number; incompletas: number;
  noEvaluadas: number; caderaIncorrecta: number; bajadaInsuficiente: number; errorMasFrecuente: string;
}

// Estado inicial: arriba, sin preparar, contadores a cero.
export function crearEstadoFlexiones(): EstadoFlexiones {
  return { fase: 'arriba', repeticiones: 0, preparado: false, activo: false, anguloMinimo: 180, framesMovimiento: 0,
    framesCadera: 0, errorCadera: false, desviacionCaderaMaxima: null, direccionCadera: null, caderaNoEvaluada: false,
    historial: [], ultimoMensaje: '' };
}
// Pone a cero todo lo del intento actual (no el contador de repeticiones ni el historial).
function limpiarIntento(e: EstadoFlexiones) {
  e.activo = false; e.fase = 'arriba'; e.anguloMinimo = 180; e.framesMovimiento = 0;
  e.framesCadera = 0; e.errorCadera = false; e.desviacionCaderaMaxima = null; e.direccionCadera = null;
  e.caderaNoEvaluada = false;
}
// Interrumpe las flexiones (por ejemplo, si se pierde el codo): descarta el intento y obliga a volver a la plancha arriba.
export function interrumpirFlexiones(e: EstadoFlexiones) {
  limpiarIntento(e); e.preparado = false; e.ultimoMensaje = '';
}

// POSICIÓN DE PLANCHA: la línea hombro-cadera debe estar cerca de la horizontal (<= 45º, a calibrar).
// Así no cuentan flexiones de codo hechas de pie o sentado. Sin cadera no se puede comprobar -> false.
export function estaEnPlancha(hombro: PuntoFlexiones, cadera: PuntoFlexiones | null): boolean {
  if (!puntoValido(cadera)) return false;
  const dx = Math.abs(hombro.x - cadera.x), dy = Math.abs(hombro.y - cadera.y);
  if (Math.hypot(dx, dy) <= 1e-6) return false;
  return Math.atan2(dy, dx) * 180 / Math.PI <= P.inclinacionMaximaPlancha;
}

// DIRECCIÓN DE LA CADERA respecto a la recta hombro-tobillo (en la imagen la y crece hacia abajo).
// El producto vectorial dice a qué lado de la recta queda la cadera; multiplicarlo por el signo de dx hace que
// el resultado no dependa de si la persona mira a la izquierda o a la derecha. Positivo = cadera por debajo (caída).
export function direccionCadera(hombro: PuntoFlexiones, cadera: PuntoFlexiones, tobillo: PuntoFlexiones): DireccionCadera {
  const dx = tobillo.x - hombro.x;
  const cruz = dx * (cadera.y - hombro.y) - (tobillo.y - hombro.y) * (cadera.x - hombro.x);
  const lado = cruz * Math.sign(dx || 1);
  return lado > 0 ? 'caída' : lado < 0 ? 'levantada' : null;
}

// Mensaje de ayuda en directo según la fase.
function feedbackMovimiento(fase: FaseFlexiones, a: number, enPlancha: boolean, preparado: boolean): string {
  if (!preparado) return enPlancha ? 'Extiende los brazos para empezar' : 'Colócate en plancha de lado a la cámara';
  if (fase === 'abajo') return 'Bajada suficiente: sube';
  if (fase === 'bajando') return a <= P.abajo + 15 ? 'Casi, baja un poco más' : 'Sigue bajando';
  return 'Baja el pecho hacia el suelo';
}

// CIERRA UN INTENTO al volver arriba. Si llegó a 'abajo' suma una repetición; si no, queda como intento
// incompleto con "Bajada insuficiente" y no suma (igual que el curl y el press).
function cerrarIntento(e: EstadoFlexiones, c: ConfiguracionFlexiones): ResultadoRepeticionFlexiones {
  const recorridoCompleto = e.fase === 'abajo';
  if (recorridoCompleto) e.repeticiones++;
  const errorBajada = !recorridoCompleto;
  const errores = [e.errorCadera ? FALLO_CADERA : '', errorBajada ? FALLO_BAJADA : ''].filter(Boolean);
  const noEvaluados = e.caderaNoEvaluada ? [NO_EVALUADA_CADERA] : [];
  const numero = e.historial.length + 1;
  const r: ResultadoRepeticionFlexiones = {
    ejercicio: 'flexiones', intento: numero, numero, numeroRepeticion: recorridoCompleto ? e.repeticiones : null,
    recorridoCompleto, evaluacionCompleta: noEvaluados.length === 0, noEvaluados,
    anguloMinimo: e.anguloMinimo, desviacionCaderaMaxima: e.desviacionCaderaMaxima, direccionCadera: e.direccionCadera,
    errorCadera: e.errorCadera, errorBajada,
    condiciones: { anguloMinimo: e.anguloMinimo, limiteBajada: c.abajo, arriba: c.arriba,
      desviacionCaderaMaxima: e.desviacionCaderaMaxima, limiteCadera: c.desviacionMaximaCadera,
      direccionCadera: e.direccionCadera, caderaEvaluada: !e.caderaNoEvaluada, umbralesProvisionales: true },
    resultado: errores.join(' + ') || (noEvaluados.length ? 'Sin errores observados; cadera no evaluada' : 'Correcta') };
  // Lo añade al historial, lo deja como último mensaje y limpia para el siguiente.
  e.historial.push(r); e.ultimoMensaje = r.resultado; depurarIntento(r); limpiarIntento(e);
  return r;
}

// FUNCIÓN PRINCIPAL: se llama en cada fotograma con los puntos del lado elegido (cadera y tobillo pueden faltar).
export function analizarFlexiones(e: EstadoFlexiones, hombro: PuntoFlexiones, codo: PuntoFlexiones, muneca: PuntoFlexiones,
  cadera: PuntoFlexiones | null, tobillo: PuntoFlexiones | null, c: ConfiguracionFlexiones = P): ResultadoFrameFlexiones {
  // 1) Ángulo del codo. Si no se puede medir (punto poco visible), se interrumpe el intento.
  const a = angulo(hombro, codo, muneca);
  if (!Number.isFinite(a)) {
    interrumpirFlexiones(e);
    return { anguloCodo: a, anguloCadera: null, enPlancha: false, fase: e.fase, repeticiones: e.repeticiones,
      cambioFase: false, repeticionSumada: false, intentoFinalizado: false,
      feedbackMovimiento: 'Recupera el brazo y vuelve arriba en plancha', feedbackCadera: 'No evaluable', historial: e.historial };
  }
  // 2) Alineación del cuerpo: ángulo hombro-cadera-tobillo (NaN si falta cadera o tobillo) y posición de plancha.
  const faseAntes = e.fase;
  const aCadera = puntoValido(cadera) && puntoValido(tobillo) ? angulo(hombro, cadera, tobillo) : NaN;
  const anguloCadera = Number.isFinite(aCadera) ? aCadera : null;
  const enPlancha = estaEnPlancha(hombro, cadera);
  let repeticionSumada = false, intentoFinalizado = false;
  // 3) PREPARADO: en plancha y con los brazos extendidos (>= 155).
  if (!e.activo && a >= c.arriba && enPlancha) e.preparado = true;
  // 4) EMPIEZA EL INTENTO: preparado y el codo baja de 140.
  if (e.preparado && !e.activo && a <= c.inicio) {
    limpiarIntento(e); e.activo = true; e.fase = 'bajando'; e.ultimoMensaje = '';
  }
  // 5) DURANTE EL INTENTO: ángulo mínimo, bajada suficiente y vigilancia de la cadera.
  if (e.activo) {
    e.framesMovimiento++;
    e.anguloMinimo = Math.min(e.anguloMinimo, a);
    if (a <= c.abajo && e.fase === 'bajando') e.fase = 'abajo';
    if (anguloCadera === null) {
      // Sin cadera o tobillo en este fotograma: la cadera queda "no evaluada" para todo el intento.
      e.caderaNoEvaluada = true; e.framesCadera = 0;
    } else {
      const desviacion = 180 - anguloCadera;
      e.desviacionCaderaMaxima = Math.max(e.desviacionCaderaMaxima ?? 0, desviacion);
      // Persistencia: el aviso solo salta si la desviación supera 20º durante 3 fotogramas seguidos.
      e.framesCadera = desviacion > c.desviacionMaximaCadera ? e.framesCadera + 1 : 0;
      if (e.framesCadera >= c.framesErrorConsecutivos && !e.errorCadera) {
        e.errorCadera = true;
        // Se guarda hacia dónde se ha ido la cadera en el momento del aviso (caída o levantada).
        e.direccionCadera = direccionCadera(hombro, cadera as PuntoFlexiones, tobillo as PuntoFlexiones);
      }
    }
    // 6) VUELVE ARRIBA (>= 155): se cierra el intento. Si no llegó abajo, solo se registra si se movió al menos
    // 30º durante 3 fotogramas (si no, era ruido y se descarta sin dejar rastro).
    if (a >= c.arriba) {
      if (e.fase === 'abajo' || (c.arriba - e.anguloMinimo >= c.excursionMinima && e.framesMovimiento >= c.framesMovimientoMinimos)) {
        const r = cerrarIntento(e, c); repeticionSumada = r.recorridoCompleto; intentoFinalizado = true;
      } else {
        limpiarIntento(e);
      }
    }
  }
  // Devuelve los ángulos, la fase, los mensajes en directo y si se ha contado o cerrado algo en este fotograma.
  const desviacionActual = anguloCadera === null ? null : 180 - anguloCadera;
  return { anguloCodo: a, anguloCadera, enPlancha, fase: e.fase, repeticiones: e.repeticiones,
    cambioFase: faseAntes !== e.fase, repeticionSumada, intentoFinalizado,
    feedbackMovimiento: e.ultimoMensaje || feedbackMovimiento(e.fase, a, enPlancha, e.preparado),
    feedbackCadera: desviacionActual === null ? 'Muestra la cadera y el tobillo de lado'
      : desviacionActual > c.desviacionMaximaCadera ? 'Alinea hombro, cadera y tobillo' : 'Cuerpo alineado',
    historial: e.historial };
}

// RESUMEN DE LA SERIE: correctas, con cadera incorrecta, con bajada insuficiente, no evaluadas y error más frecuente.
export function calcularResumenSesionFlexiones(historial: ResultadoRepeticionFlexiones[]): ResumenSesionFlexiones {
  const total = historial.length;
  const correctas = historial.filter(r => r.recorridoCompleto && r.evaluacionCompleta && !r.errorCadera && !r.errorBajada).length;
  const caderaIncorrecta = historial.filter(r => r.errorCadera).length;
  const bajadaInsuficiente = historial.filter(r => r.errorBajada).length;
  return { total, correctas, porcentajeCorrectas: total ? correctas / total * 100 : 0,
    completas: historial.filter(r => r.recorridoCompleto).length, incompletas: historial.filter(r => !r.recorridoCompleto).length,
    noEvaluadas: historial.filter(r => !r.evaluacionCompleta).length, caderaIncorrecta, bajadaInsuficiente,
    errorMasFrecuente: errorPrincipal([[FALLO_CADERA, caderaIncorrecta], [FALLO_BAJADA, bajadaInsuficiente]]) };
}
