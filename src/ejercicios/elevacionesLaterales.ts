// ANÁLISIS DE LAS ELEVACIONES LATERALES (vista frontal, los dos brazos a la vez).
// Cada fotograma recibe hombro, codo y cadera de los dos lados. El ángulo cadera-hombro-codo de cada brazo
// (0º = brazo pegado al cuerpo, 90º = brazo horizontal) mueve una máquina de estados copiada del press:
// esperar la posición baja, subir los dos brazos hasta la altura del hombro y contar al volver abajo.
// Avisos: subir por encima del hombro (persistente 3 fotogramas) y descompensación entre brazos (misma regla de
// simetría que el press: diferencia > 15º en >= 20 % de los fotogramas del intento).
// TODOS LOS UMBRALES SON PROVISIONALES (a calibrar): están en PARAMETROS_ELEVACIONES de parametros.ts.
import { PARAMETROS_ELEVACIONES as P } from './parametros';
import { angulo, depurarIntento, errorPrincipal } from './registro';
import type { PuntoAnalisis, RegistroIntento } from './registro';

// Tipos: punto, configuración y fases ('esperando' = aún no ha bajado los brazos, 'abajo', 'arriba').
export type PuntoElevaciones = PuntoAnalisis;
export type ConfiguracionElevaciones = typeof P;
export type FaseElevaciones = 'esperando' | 'abajo' | 'arriba';

// Textos de los avisos y de la clasificación de un intento que no llegó arriba.
export const FALLO_ALTURA = 'Subir por encima del hombro';
export const FALLO_SIMETRIA = 'Descompensación entre brazos';
export const FALLO_RECORRIDO = 'Elevación insuficiente';

// Lo que se guarda de cada intento terminado.
export interface ResultadoRepeticionElevaciones extends RegistroIntento {
  numero: number; maxIzquierdo: number; maxDerecho: number; diferenciaMedia: number; diferenciaMaxima: number;
  porcentajeDescompensado: number; errorAltura: boolean; errorSimetria: boolean; errorRecorrido: boolean; resultado: string;
}
// ESTADO entre fotogramas: fase, contador, estadísticas del intento actual (como el press) e historial.
export interface EstadoElevaciones {
  fase: FaseElevaciones; repeticiones: number; activo: boolean;
  framesAnalizados: number; framesDescompensados: number; sumaDiferencias: number; diferenciaMaxima: number;
  maxIzquierdo: number; maxDerecho: number; excursion: number; framesAltura: number; errorAltura: boolean;
  historial: ResultadoRepeticionElevaciones[]; ultimoMensaje: string;
}
// Lo que devuelve el análisis de UN fotograma.
export interface ResultadoFrameElevaciones {
  anguloIzquierdo: number; anguloDerecho: number; diferenciaAngular: number; fase: FaseElevaciones; repeticiones: number;
  cambioFase: boolean; repeticionSumada: boolean; intentoFinalizado: boolean;
  feedbackMovimiento: string; feedbackSimetria: string; feedbackAltura: string; historial: ResultadoRepeticionElevaciones[];
}
// Resumen de la serie.
export interface ResumenSesionElevaciones {
  total: number; correctas: number; porcentajeCorrectas: number; completas: number; incompletas: number;
  porEncimaHombro: number; descompensadas: number; errorMasFrecuente: string;
}

// Estado inicial: esperando a que los dos brazos estén abajo.
export function crearEstadoElevaciones(): EstadoElevaciones {
  return { fase: 'esperando', repeticiones: 0, activo: false, framesAnalizados: 0, framesDescompensados: 0,
    sumaDiferencias: 0, diferenciaMaxima: 0, maxIzquierdo: 0, maxDerecho: 0, excursion: 0, framesAltura: 0,
    errorAltura: false, historial: [], ultimoMensaje: '' };
}
// Pone a cero las estadísticas del intento actual.
function reiniciarDatosRepeticion(e: EstadoElevaciones) {
  e.activo = false; e.framesAnalizados = 0; e.framesDescompensados = 0; e.sumaDiferencias = 0; e.diferenciaMaxima = 0;
  e.maxIzquierdo = 0; e.maxDerecho = 0; e.excursion = 0; e.framesAltura = 0; e.errorAltura = false;
}
// Interrumpe (por ejemplo, si se pierde un brazo): vuelve a esperar la posición baja.
export function interrumpirElevaciones(e: EstadoElevaciones) {
  reiniciarDatosRepeticion(e); e.fase = 'esperando'; e.ultimoMensaje = '';
}

// Mensaje en directo según la fase.
function feedbackMovimiento(fase: FaseElevaciones): string {
  return fase === 'esperando' ? 'Baja los dos brazos junto al cuerpo'
    : fase === 'abajo' ? 'Sube los brazos hasta la altura de los hombros' : 'Baja los brazos con control';
}

// CIERRA UN INTENTO al volver abajo: completo si llegó arriba (suma); descompensación y altura según lo medido.
function finalizarIntento(e: EstadoElevaciones, c: ConfiguracionElevaciones): ResultadoRepeticionElevaciones {
  const recorridoCompleto = e.fase === 'arriba';
  if (recorridoCompleto) e.repeticiones++;
  const diferenciaMedia = e.framesAnalizados ? e.sumaDiferencias / e.framesAnalizados : 0;
  const porcentajeDescompensado = e.framesAnalizados ? e.framesDescompensados / e.framesAnalizados * 100 : 0;
  const errorSimetria = porcentajeDescompensado >= c.porcentajeDescompensado;
  const errorRecorrido = !recorridoCompleto;
  const errores = [e.errorAltura ? FALLO_ALTURA : '', errorSimetria ? FALLO_SIMETRIA : '', errorRecorrido ? FALLO_RECORRIDO : ''].filter(Boolean);
  const numero = e.historial.length + 1;
  const r: ResultadoRepeticionElevaciones = {
    ejercicio: 'elevaciones-laterales', intento: numero, numero, numeroRepeticion: recorridoCompleto ? e.repeticiones : null,
    recorridoCompleto, evaluacionCompleta: true, noEvaluados: [],
    maxIzquierdo: e.maxIzquierdo, maxDerecho: e.maxDerecho, diferenciaMedia, diferenciaMaxima: e.diferenciaMaxima,
    porcentajeDescompensado, errorAltura: e.errorAltura, errorSimetria, errorRecorrido,
    condiciones: { maxIzquierdo: e.maxIzquierdo, maxDerecho: e.maxDerecho, arriba: c.arriba, abajo: c.abajo,
      limiteAltura: c.alturaMaxima, diferenciaMaxima: e.diferenciaMaxima, porcentajeDescompensado,
      limiteSimetria: c.diferenciaMaxima, limitePorcentaje: c.porcentajeDescompensado, umbralesProvisionales: true },
    resultado: errores.join(' + ') || 'Correcta' };
  e.historial.push(r); e.ultimoMensaje = r.resultado; depurarIntento(r);
  return r;
}

// FUNCIÓN PRINCIPAL: hombro, codo y cadera izquierdos (hi, ci, cadi) y derechos (hd, cd, cadd).
export function analizarElevacionesLaterales(e: EstadoElevaciones, hi: PuntoElevaciones, ci: PuntoElevaciones,
  cadi: PuntoElevaciones, hd: PuntoElevaciones, cd: PuntoElevaciones, cadd: PuntoElevaciones,
  c: ConfiguracionElevaciones = P): ResultadoFrameElevaciones {
  // 1) Ángulo de cada brazo (vértice en el hombro) y diferencia. Si alguno no se puede medir, se interrumpe.
  const ai = angulo(cadi, hi, ci), ad = angulo(cadd, hd, cd), d = Math.abs(ai - ad);
  if (!Number.isFinite(ai) || !Number.isFinite(ad)) {
    interrumpirElevaciones(e);
    return { anguloIzquierdo: ai, anguloDerecho: ad, diferenciaAngular: d, fase: e.fase, repeticiones: e.repeticiones,
      cambioFase: false, repeticionSumada: false, intentoFinalizado: false,
      feedbackMovimiento: 'Recupera los dos brazos y bájalos junto al cuerpo', feedbackSimetria: 'No evaluable',
      feedbackAltura: 'No evaluable', historial: e.historial };
  }
  // 2) ¿Los dos brazos abajo (<= 30)? ¿Los dos arriba (>= 80)?
  const faseAntes = e.fase;
  const bajos = ai <= c.abajo && ad <= c.abajo;
  const altos = ai >= c.arriba && ad >= c.arriba;
  let sumada = false, finalizado = false;
  // 3) Primero hay que bajar los dos brazos para empezar.
  if (e.fase === 'esperando' && bajos) e.fase = 'abajo';
  else if (e.fase !== 'esperando') {
    // 4) Al salir de la posición baja empieza el intento (el reposo abajo no cuenta para la simetría).
    if (!bajos && !e.activo) { reiniciarDatosRepeticion(e); e.activo = true; e.ultimoMensaje = ''; }
    if (e.activo) {
      // 5) DURANTE EL INTENTO: altura máxima de cada brazo, recorrido, simetría y altura excesiva.
      e.maxIzquierdo = Math.max(e.maxIzquierdo, ai); e.maxDerecho = Math.max(e.maxDerecho, ad);
      e.excursion = Math.max(e.excursion, Math.max(ai, ad) - c.abajo);
      e.framesAnalizados++; e.sumaDiferencias += d; e.diferenciaMaxima = Math.max(e.diferenciaMaxima, d);
      if (d > c.diferenciaMaxima) e.framesDescompensados++;
      e.framesAltura = Math.max(ai, ad) > c.alturaMaxima ? e.framesAltura + 1 : 0;
      e.errorAltura ||= e.framesAltura >= c.framesErrorConsecutivos;
      if (e.fase === 'abajo' && altos) e.fase = 'arriba';
      // 6) AL VOLVER ABAJO se cierra: cuenta si llegó arriba, o se registra si subió 25º durante 3 fotogramas.
      if (bajos) {
        if (e.fase === 'arriba' || (e.excursion >= c.excursionMinima && e.framesAnalizados >= c.framesMovimientoMinimos)) {
          const r = finalizarIntento(e, c); sumada = r.recorridoCompleto; finalizado = true;
        }
        reiniciarDatosRepeticion(e); e.fase = 'abajo';
      }
    }
  }
  return { anguloIzquierdo: ai, anguloDerecho: ad, diferenciaAngular: d, fase: e.fase, repeticiones: e.repeticiones,
    cambioFase: faseAntes !== e.fase, repeticionSumada: sumada, intentoFinalizado: finalizado,
    feedbackMovimiento: e.ultimoMensaje || feedbackMovimiento(e.fase),
    feedbackSimetria: d <= c.diferenciaMaxima ? 'Movimiento simétrico' : 'Sube los dos brazos al mismo nivel',
    feedbackAltura: Math.max(ai, ad) > c.alturaMaxima ? 'No subas por encima de los hombros' : 'Altura correcta',
    historial: e.historial };
}

// RESUMEN DE LA SERIE.
export function calcularResumenSesionElevaciones(historial: ResultadoRepeticionElevaciones[]): ResumenSesionElevaciones {
  const total = historial.length;
  const correctas = historial.filter(r => r.recorridoCompleto && !r.errorAltura && !r.errorSimetria).length;
  const porEncimaHombro = historial.filter(r => r.errorAltura).length;
  const descompensadas = historial.filter(r => r.errorSimetria).length;
  const incompletas = historial.filter(r => !r.recorridoCompleto).length;
  return { total, correctas, porcentajeCorrectas: total ? correctas / total * 100 : 0,
    completas: total - incompletas, incompletas, porEncimaHombro, descompensadas,
    errorMasFrecuente: errorPrincipal([[FALLO_ALTURA, porEncimaHombro], [FALLO_SIMETRIA, descompensadas], [FALLO_RECORRIDO, incompletas]]) };
}
