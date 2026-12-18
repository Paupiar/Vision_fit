// MOTOR COMÚN DE LOS EJERCICIOS PUSH / PULL / LEGS NUEVOS.
// Todos siguen el mismo esquema que flexiones, zancada o elevaciones laterales, así que en lugar de copiar
// 150 líneas por ejercicio, cada uno se describe con una DEFINICIÓN y este motor ejecuta la máquina de estados:
//
//   REPOSO --(medida pasa el umbral de inicio)--> MOVIENDO --(llega al objetivo)--> OBJETIVO
//      ^                                                                              |
//      +-------------------- (vuelve al reposo: se cierra el intento) ----------------+
//
// - La medida principal puede "bajar" (ángulo del codo en un remo) o "subir" (cadera en un hip thrust).
// - Al volver al reposo se cierra el intento: suma una repetición si llegó al objetivo; si no, queda como
//   intento incompleto (no suma) o se descarta como ruido si apenas hubo movimiento.
// - Cada aviso es una REGLA con una medida geométrica y un umbral, de uno de estos tres tipos:
//     · persistente: error si supera el límite N fotogramas seguidos (como la cadera de las flexiones);
//     · porcentaje: error si lo supera en >= X % de los fotogramas del intento (como la simetría del press);
//     · alcance: error si NUNCA cumple la condición durante el intento (como "la barbilla pasa la barra").
// - Si una regla no se puede medir (falta un punto opcional), queda "no evaluada": ni error ni correcta.
// Los ejercicios originales (curl, sentadilla, press) y los cuatro anteriores NO usan este motor.
import { angulo, depurarIntento, errorPrincipal, puntoValido } from './registro';
// Se reutiliza la medida del tronco de la sentadilla (sin modificarla).
import { calcularInclinacionTronco } from './sentadilla';
import type { PuntoAnalisis, RegistroIntento } from './registro';
import type { EjercicioId } from './tipos';

// Puntos por nombre (ya en píxeles). null = punto no válido en este fotograma.
export type PuntosEjercicio = Record<string, PuntoAnalisis | null | undefined>;
// Valores tomados en reposo antes de empezar (por ejemplo, la inclinación inicial del tronco).
export type Referencias = Record<string, number | null>;
export type FaseEjercicio = 'reposo' | 'moviendo' | 'objetivo';

// Lo común a las tres clases de regla.
interface ReglaBase {
  id: string;                 // clave interna
  texto: string;              // nombre del aviso en el historial ("Codo desplazado")
  etiqueta: string;           // etiqueta corta en directo ("Codo")
  unidad: string;             // '°' para ángulos, '' para proporciones
  extremo: 'max' | 'min';     // qué valor del intento se guarda (el peor en persistente, el mejor en alcance)
  medir(p: PuntosEjercicio, ref: Referencias): number | null;   // null = no medible en este fotograma
  textoNoEvaluado: string;    // motivo si queda sin evaluar
  consejo: string;            // mensaje en directo cuando la medida está mal
  textoBien: string;          // mensaje en directo cuando está bien
}
export interface ReglaPersistente extends ReglaBase { tipo: 'persistente'; supera(v: number): boolean; frames: number }
export interface ReglaPorcentaje extends ReglaBase { tipo: 'porcentaje'; supera(v: number): boolean; porcentaje: number }
export interface ReglaAlcance extends ReglaBase { tipo: 'alcance'; cumple(v: number): boolean }
export type Regla = ReglaPersistente | ReglaPorcentaje | ReglaAlcance;

// Umbrales del conteo (todos en parametros.ts).
export interface UmbralesConteo { reposo: number; inicio: number; objetivo: number; excursionMinima: number; framesMovimientoMinimos: number }

// DEFINICIÓN DE UN EJERCICIO: medida principal, umbrales, postura previa opcional, referencias y avisos.
export interface DefinicionEjercicio {
  id: EjercicioId;
  principal: { etiqueta: string; unidad: string; sentido: 'baja' | 'sube'; medir(p: PuntosEjercicio): number };
  umbrales: UmbralesConteo;
  textoRecorrido: string;                                           // clasificación de un intento sin llegar al objetivo
  postura?: { cumple(p: PuntosEjercicio): boolean; texto: string }; // condición para poder empezar (p. ej. tronco inclinado)
  referencias?(p: PuntosEjercicio): Referencias;                    // se toman en cada fotograma de reposo antes de empezar
  reglas: Regla[];
  textos: { preparar: string; empezar: string; moviendo: string; objetivo: string; perdida: string };
}

// Seguimiento de una regla durante el intento actual.
interface EstadoRegla { frames: number; error: boolean; noMedible: boolean; medidos: number; malos: number; cumplido: boolean; valor: number | null }
// Lo que se guarda de cada intento terminado.
export interface ResultadoIntento extends RegistroIntento {
  numero: number; extremoPrincipal: number; errores: string[];
  avisos: Record<string, boolean>; medidas: Record<string, number | null>; resultado: string;
}
// ESTADO entre fotogramas.
export interface EstadoEjercicio {
  fase: FaseEjercicio; repeticiones: number; preparado: boolean; activo: boolean;
  extremo: number; framesMovimiento: number; referencias: Referencias;
  reglas: Record<string, EstadoRegla>; historial: ResultadoIntento[]; ultimoMensaje: string;
}
// Lo que devuelve el análisis de UN fotograma.
export interface ResultadoFrameEjercicio {
  principal: number; valores: Record<string, number | null>; fase: FaseEjercicio; repeticiones: number;
  cambioFase: boolean; repeticionSumada: boolean; intentoFinalizado: boolean;
  feedbackMovimiento: string; avisos: { etiqueta: string; texto: string }[]; historial: ResultadoIntento[];
}
// Resumen de la serie.
export interface ResumenEjercicio {
  total: number; correctas: number; porcentajeCorrectas: number; completas: number; incompletas: number;
  noEvaluadas: number; porRegla: Record<string, number>; errorMasFrecuente: string;
}

// Estado vacío de una regla.
function reglaVacia(): EstadoRegla {
  return { frames: 0, error: false, noMedible: false, medidos: 0, malos: 0, cumplido: false, valor: null };
}
// Estado inicial: reposo, sin preparar.
export function crearEstadoEjercicio(d: DefinicionEjercicio): EstadoEjercicio {
  return { fase: 'reposo', repeticiones: 0, preparado: false, activo: false, extremo: NaN, framesMovimiento: 0,
    referencias: {}, reglas: Object.fromEntries(d.reglas.map(r => [r.id, reglaVacia()])), historial: [], ultimoMensaje: '' };
}
// Pone a cero lo del intento actual (no el contador, ni el historial, ni las referencias).
function limpiarIntento(d: DefinicionEjercicio, e: EstadoEjercicio) {
  e.activo = false; e.fase = 'reposo'; e.extremo = NaN; e.framesMovimiento = 0;
  e.reglas = Object.fromEntries(d.reglas.map(r => [r.id, reglaVacia()]));
}
// Interrumpe (por ejemplo, si se pierde un punto obligatorio): descarta el intento y obliga a volver al reposo.
export function interrumpirEjercicio(d: DefinicionEjercicio, e: EstadoEjercicio) {
  limpiarIntento(d, e); e.preparado = false; e.ultimoMensaje = '';
}

// Guarda el valor extremo que pide la regla (el mayor o el menor).
function acumular(r: Regla, s: EstadoRegla, v: number) {
  s.valor = s.valor === null ? v : r.extremo === 'max' ? Math.max(s.valor, v) : Math.min(s.valor, v);
}
// Actualiza una regla con la medida de este fotograma (solo durante el intento).
function actualizarRegla(r: Regla, s: EstadoRegla, v: number | null) {
  if (v === null || !Number.isFinite(v)) { s.noMedible = true; s.frames = 0; return; }
  s.medidos++; acumular(r, s, v);
  if (r.tipo === 'persistente') {
    s.frames = r.supera(v) ? s.frames + 1 : 0;
    s.error ||= s.frames >= r.frames;
  } else if (r.tipo === 'porcentaje') {
    if (r.supera(v)) s.malos++;
  } else if (r.cumple(v)) {
    s.cumplido = true;
  }
}
// Decide al cerrar el intento si la regla es error, correcta o no evaluada.
function cerrarRegla(r: Regla, s: EstadoRegla): 'error' | 'ok' | 'noEvaluado' {
  if (r.tipo === 'persistente') return s.error ? 'error' : s.noMedible ? 'noEvaluado' : 'ok';
  if (r.tipo === 'porcentaje') return s.medidos === 0 ? 'noEvaluado' : s.malos / s.medidos * 100 >= r.porcentaje ? 'error' : 'ok';
  return s.cumplido ? 'ok' : s.noMedible || s.medidos === 0 ? 'noEvaluado' : 'error';
}

// CIERRA UN INTENTO al volver al reposo.
function cerrarIntento(d: DefinicionEjercicio, e: EstadoEjercicio): ResultadoIntento {
  const recorridoCompleto = e.fase === 'objetivo';
  if (recorridoCompleto) e.repeticiones++;
  const avisos: Record<string, boolean> = {}, medidas: Record<string, number | null> = {};
  const errores: string[] = [], noEvaluados: string[] = [];
  for (const r of d.reglas) {
    const s = e.reglas[r.id], veredicto = cerrarRegla(r, s);
    avisos[r.id] = veredicto === 'error';
    // En las reglas de porcentaje se guarda el % de fotogramas fuera del límite; en el resto, el valor extremo.
    medidas[r.id] = r.tipo === 'porcentaje' ? (s.medidos ? s.malos / s.medidos * 100 : null) : s.valor;
    if (veredicto === 'error') errores.push(r.texto);
    if (veredicto === 'noEvaluado') noEvaluados.push(r.textoNoEvaluado);
  }
  if (!recorridoCompleto) errores.push(d.textoRecorrido);
  const numero = e.historial.length + 1;
  const resultado = errores.join(' + ') || (noEvaluados.length ? 'Sin errores observados; evaluación parcial' : 'Correcta');
  const r: ResultadoIntento = {
    ejercicio: d.id, intento: numero, numero, numeroRepeticion: recorridoCompleto ? e.repeticiones : null,
    recorridoCompleto, evaluacionCompleta: noEvaluados.length === 0, noEvaluados,
    extremoPrincipal: e.extremo, errores, avisos, medidas, resultado,
    condiciones: { extremoPrincipal: e.extremo, ...d.umbrales, ...medidas, umbralesProvisionales: true } };
  e.historial.push(r); e.ultimoMensaje = resultado; depurarIntento(r); limpiarIntento(d, e);
  return r;
}

// Mensaje de ayuda en directo según la fase.
function feedback(d: DefinicionEjercicio, e: EstadoEjercicio, posturaOk: boolean): string {
  if (!e.preparado) return posturaOk ? d.textos.preparar : d.postura?.texto ?? d.textos.preparar;
  return e.fase === 'objetivo' ? d.textos.objetivo : e.fase === 'moviendo' ? d.textos.moviendo : d.textos.empezar;
}

// FUNCIÓN PRINCIPAL: analiza un fotograma con la definición del ejercicio.
export function analizarEjercicio(d: DefinicionEjercicio, e: EstadoEjercicio, p: PuntosEjercicio): ResultadoFrameEjercicio {
  // 1) Medida principal. Si no se puede medir, se interrumpe el intento.
  const v = d.principal.medir(p);
  const vacio = { etiqueta: '', texto: '' };
  if (!Number.isFinite(v)) {
    interrumpirEjercicio(d, e);
    return { principal: v, valores: {}, fase: e.fase, repeticiones: e.repeticiones, cambioFase: false,
      repeticionSumada: false, intentoFinalizado: false, feedbackMovimiento: d.textos.perdida,
      avisos: d.reglas.map(r => ({ ...vacio, etiqueta: r.etiqueta, texto: 'No evaluable' })), historial: e.historial };
  }
  // 2) Posición respecto a los umbrales. Con sentido 'baja' (s = 1) los valores pequeños son el objetivo;
  //    con 'sube' (s = -1) se invierte la comparación.
  const U = d.umbrales, s = d.principal.sentido === 'baja' ? 1 : -1;
  const enReposo = s * v >= s * U.reposo, empezado = s * v <= s * U.inicio, enObjetivo = s * v <= s * U.objetivo;
  const faseAntes = e.fase;
  let repeticionSumada = false, intentoFinalizado = false;
  // 3) PREPARADO: en reposo y con la postura correcta. Mientras tanto se actualizan las referencias.
  const posturaOk = !d.postura || d.postura.cumple(p);
  if (!e.activo && enReposo) {
    e.preparado = posturaOk;
    if (posturaOk && d.referencias) e.referencias = d.referencias(p);
  }
  // 4) Medidas de las reglas en este fotograma (con las referencias tomadas en reposo).
  const valores: Record<string, number | null> = {};
  for (const r of d.reglas) {
    const m = r.medir(p, e.referencias);
    valores[r.id] = m !== null && Number.isFinite(m) ? m : null;
  }
  // 5) EMPIEZA EL INTENTO: preparado y la medida pasa el umbral de inicio.
  if (e.preparado && !e.activo && empezado) {
    limpiarIntento(d, e); e.activo = true; e.fase = 'moviendo'; e.ultimoMensaje = '';
  }
  // 6) DURANTE EL INTENTO: valor extremo, objetivo y reglas.
  if (e.activo) {
    e.framesMovimiento++;
    e.extremo = Number.isNaN(e.extremo) ? v : s > 0 ? Math.min(e.extremo, v) : Math.max(e.extremo, v);
    if (enObjetivo && e.fase === 'moviendo') e.fase = 'objetivo';
    for (const r of d.reglas) actualizarRegla(r, e.reglas[r.id], valores[r.id]);
    // 7) VUELVE AL REPOSO: se cierra el intento, o se descarta como ruido si apenas hubo movimiento.
    //    Con menos de 3 fotogramas de movimiento siempre es ruido, aunque toque el objetivo (una repetición
    //    entera en 66 ms es imposible: suele ser un salto de MediaPipe).
    if (enReposo) {
      const suficiente = e.framesMovimiento >= U.framesMovimientoMinimos;
      if (suficiente && (e.fase === 'objetivo' || Math.abs(U.reposo - e.extremo) >= U.excursionMinima)) {
        const r = cerrarIntento(d, e); repeticionSumada = r.recorridoCompleto; intentoFinalizado = true;
      } else {
        limpiarIntento(d, e);
      }
    }
  }
  // Mensajes en directo de cada aviso.
  const avisos = d.reglas.map(r => {
    const m = valores[r.id];
    const mal = m === null ? null : r.tipo === 'alcance' ? !r.cumple(m) : r.supera(m);
    return { etiqueta: r.etiqueta, texto: mal === null ? 'No medible ahora' : mal ? r.consejo : r.textoBien };
  });
  return { principal: v, valores, fase: e.fase, repeticiones: e.repeticiones, cambioFase: faseAntes !== e.fase,
    repeticionSumada, intentoFinalizado, feedbackMovimiento: e.ultimoMensaje || feedback(d, e, posturaOk), avisos, historial: e.historial };
}

// RESUMEN DE LA SERIE: correctas, completas, no evaluadas, intentos con cada aviso y el error más frecuente.
export function calcularResumenEjercicio(d: DefinicionEjercicio, historial: ResultadoIntento[]): ResumenEjercicio {
  const total = historial.length;
  const correctas = historial.filter(r => r.recorridoCompleto && r.evaluacionCompleta && r.errores.length === 0).length;
  const incompletas = historial.filter(r => !r.recorridoCompleto).length;
  const porRegla = Object.fromEntries(d.reglas.map(r => [r.id, historial.filter(h => h.avisos[r.id]).length]));
  return { total, correctas, porcentajeCorrectas: total ? correctas / total * 100 : 0, completas: total - incompletas, incompletas,
    noEvaluadas: historial.filter(r => !r.evaluacionCompleta).length, porRegla,
    errorMasFrecuente: errorPrincipal([[d.textoRecorrido, incompletas], ...d.reglas.map(r => [r.texto, porRegla[r.id]] as [string, number])]) };
}

// ==================================================
// MEDIDAS GEOMÉTRICAS COMUNES
// ==================================================
// Dirección del segmento a -> b en grados (0 = hacia abajo en la imagen; signo según el lado). Sirve para medir
// cuánto gira un segmento respecto a una referencia (por ejemplo, el brazo en la extensión de tríceps).
export function direccion(a: PuntoAnalisis, b: PuntoAnalisis): number {
  return Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI;
}
// Diferencia entre dos direcciones, en grados (0 a 180), teniendo en cuenta que dan la vuelta.
export function diferenciaDireccion(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}
// ¿Son válidos (visibles y con coordenadas reales) todos estos puntos?
export function puntosValidos(p: PuntosEjercicio, ...nombres: string[]): boolean {
  return nombres.every(n => puntoValido(p[n]));
}
// Ángulo en el vértice b a partir de los nombres de tres puntos; NaN si falta alguno.
export function anguloPuntos(p: PuntosEjercicio, a: string, b: string, c: string): number {
  const A = p[a], B = p[b], C = p[c];
  return puntoValido(A) && puntoValido(B) && puntoValido(C) ? angulo(A, B, C) : NaN;
}
// Convierte una medida en "opcional": null si no se puede medir.
export function opcional(v: number): number | null {
  return Number.isFinite(v) ? v : null;
}
// Inclinación del tronco (hombro-cadera) respecto a la vertical, igual que en la sentadilla; null si falta un punto.
export function inclinacionTronco(p: PuntosEjercicio, hombro = 'hombro', cadera = 'cadera'): number | null {
  const H = p[hombro], C = p[cadera];
  return puntoValido(H) && puntoValido(C) ? opcional(calcularInclinacionTronco(H, C)) : null;
}
// Dirección del segmento entre dos puntos por nombre; null si falta alguno.
export function direccionPuntos(p: PuntosEjercicio, a: string, b: string): number | null {
  const A = p[a], B = p[b];
  return puntoValido(A) && puntoValido(B) ? direccion(A, B) : null;
}
