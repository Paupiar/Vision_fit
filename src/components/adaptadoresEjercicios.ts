// ADAPTADORES DE LOS EJERCICIOS NUEVOS (flexiones, zancada, elevaciones laterales y sentadilla frontal).
// Cada adaptador une un analizador de src/ejercicios/ con las pantallas genéricas de cámara y vídeo
// (EjercicioNuevoCameraPreview y EjercicioNuevoVideoPreview). Dice:
// - qué puntos de MediaPipe necesita y cuáles son obligatorios (si se pierde uno, se interrumpe el intento);
// - qué líneas del esqueleto dibujar;
// - los textos de preparación;
// - cómo traducir el resultado de cada fotograma, el historial y el resumen a datos que la interfaz sabe pintar.
// Así el análisis sigue separado de la interfaz y no hace falta copiar 3.000 líneas de componente por ejercicio.
// Curl, sentadilla lateral y press NO usan este archivo: conservan sus componentes originales.
import { convertirAPixeles, dibujarConexion, dibujarLandmark, esLandmarkValido } from '../mediapipe/dibujo';
import type { PuntoPose } from '../mediapipe/dibujo';
import type { Lado } from '../ejercicios/landmarks';
import { LANDMARKS_ELEVACIONES, LANDMARKS_FLEXIONES, LANDMARKS_SENTADILLA_FRONTAL, LANDMARKS_ZANCADA } from '../ejercicios/landmarks';
import type { EjercicioId } from '../ejercicios/tipos';
import type { PuntoAnalisis, RegistroIntento } from '../ejercicios/registro';
import { analizarFlexiones, calcularResumenSesionFlexiones, crearEstadoFlexiones, interrumpirFlexiones } from '../ejercicios/flexiones';
import { analizarElevacionesLaterales, calcularResumenSesionElevaciones, crearEstadoElevaciones, interrumpirElevaciones } from '../ejercicios/elevacionesLaterales';
import { analizarSentadillaFrontal, calcularResumenSesionSentadillaFrontal, crearEstadoSentadillaFrontal, interrumpirSentadillaFrontal } from '../ejercicios/sentadillaFrontal';
import { analizarEjercicio, calcularResumenEjercicio, crearEstadoEjercicio, interrumpirEjercicio } from '../ejercicios/motorEjercicio';
import type { DefinicionEjercicio } from '../ejercicios/motorEjercicio';
import { DEFINICION_ELEVACION_TALONES } from '../ejercicios/elevacionTalones';
import { LANDMARKS_ELEVACION_TALONES } from '../ejercicios/landmarks';
import { DEFINICION_STEP_UP } from '../ejercicios/stepUp';
import { LANDMARKS_STEP_UP } from '../ejercicios/landmarks';
import { DEFINICION_HIP_THRUST } from '../ejercicios/hipThrust';
import { LANDMARKS_HIP_THRUST } from '../ejercicios/landmarks';
import { DEFINICION_PESO_MUERTO_RUMANO } from '../ejercicios/pesoMuertoRumano';
import { LANDMARKS_PESO_MUERTO_RUMANO } from '../ejercicios/landmarks';
import { DEFINICION_SENTADILLA_BULGARA } from '../ejercicios/sentadillaBulgara';
import { LANDMARKS_SENTADILLA_BULGARA } from '../ejercicios/landmarks';
import { DEFINICION_JALON_PECHO } from '../ejercicios/jalonPecho';
import { LANDMARKS_JALON_PECHO } from '../ejercicios/landmarks';
import { DEFINICION_REMO_INVERTIDO } from '../ejercicios/remoInvertido';
import { LANDMARKS_REMO_INVERTIDO } from '../ejercicios/landmarks';
import { DEFINICION_DOMINADAS } from '../ejercicios/dominadas';
import { LANDMARKS_DOMINADAS } from '../ejercicios/landmarks';
import { DEFINICION_REMO_MANCUERNA } from '../ejercicios/remo';
import { DEFINICION_REMO_BARRA } from '../ejercicios/remo';
import { LANDMARKS_REMO } from '../ejercicios/landmarks';
import { DEFINICION_FLEXIONES_PICA } from '../ejercicios/flexionesPica';
import { LANDMARKS_FLEXIONES_PICA } from '../ejercicios/landmarks';
import { DEFINICION_FONDOS } from '../ejercicios/fondos';
import { LANDMARKS_FONDOS } from '../ejercicios/landmarks';
import { DEFINICION_PATADA_TRICEPS } from '../ejercicios/patadaTriceps';
import { LANDMARKS_PATADA_TRICEPS } from '../ejercicios/landmarks';
import { DEFINICION_ELEVACIONES_FRONTALES } from '../ejercicios/elevacionesFrontales';
import { LANDMARKS_ELEVACIONES_FRONTALES } from '../ejercicios/landmarks';
import { DEFINICION_EXTENSION_TRICEPS } from '../ejercicios/extensionTriceps';
import { LANDMARKS_EXTENSION_TRICEPS } from '../ejercicios/landmarks';
import { analizarZancada, calcularResumenSesionZancada, crearEstadoZancada, interrumpirZancada } from '../ejercicios/zancada';

// Puntos ya convertidos a píxeles, por nombre. null = el punto no es válido en este fotograma.
export type PuntosPixel = Record<string, PuntoAnalisis | null>;
// Una cifra que se muestra en pantalla (etiqueta + valor).
export interface MetricaVisible { etiqueta: string; valor: string | number }
// Un aviso técnico en directo (por ejemplo, "Cadera" -> "Cuerpo alineado").
export interface AvisoVisible { etiqueta: string; texto: string }
// Lo que la interfaz necesita de UN fotograma analizado.
export interface FrameVisible {
  repeticiones: number; fase: string; metricas: MetricaVisible[]; feedbackMovimiento: string;
  avisos: AvisoVisible[]; intentoFinalizado: boolean; destacar: boolean;
}
// Un intento del historial: número, resultado, registro común (para DetalleIntento) y líneas con sus medidas.
export interface IntentoVisible { numero: number; resultado: string; registro: RegistroIntento; detalles: string[] }
// Resumen de la serie con el formato de ResultadoSesion.
export interface ResumenVisible {
  total: number; correctas: number; porcentajeCorrectas: number; metricas: MetricaVisible[]; errorMasFrecuente: string;
}
// Una sesión de análisis: guarda el estado del ejercicio y expone lo que la interfaz usa.
export interface SesionEjercicio {
  analizar(puntos: PuntosPixel): FrameVisible;
  interrumpir(): void;
  historial(): IntentoVisible[];
  resumen(): ResumenVisible;
}
// Descripción completa de un ejercicio nuevo para las pantallas genéricas.
export interface AdaptadorEjercicio {
  id: EjercicioId;
  nombre: string;                       // para mensajes de consola y error ("flexiones")
  puntos(lado: Lado): Record<string, number>;
  obligatorios: string[];               // si falta alguno, se interrumpe el intento
  conexiones: [string, string][];       // líneas del esqueleto que se dibujan
  introduccion: string; instrucciones: string[]; valorDetalle(lado: Lado): string;
  mensajeCuentaAtras: string; mensajeInicial: string; mensajePerdida: string;
  crearSesion(): SesionEjercicio;
}

// Redondea un ángulo para mostrarlo; si no se puede medir, muestra un guion.
function grados(valor: number | null | undefined): string {
  return valor === null || valor === undefined || !Number.isFinite(valor) ? '—' : `${Math.round(valor)}°`;
}
// Comprueba que los obligatorios existen (la pantalla ya lo garantiza; aquí solo se estrecha el tipo).
function obligatorio(p: PuntosPixel, nombre: string): PuntoAnalisis {
  const punto = p[nombre];
  if (!punto) throw new Error(`Falta el punto obligatorio ${nombre}`);
  return punto;
}

// ==================================================
// FLEXIONES (vista lateral)
// ==================================================
const ADAPTADOR_FLEXIONES: AdaptadorEjercicio = {
  id: 'flexiones', nombre: 'flexiones',
  puntos: lado => LANDMARKS_FLEXIONES[lado],
  obligatorios: ['hombro', 'codo', 'muneca'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera'], ['cadera', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de las flexiones.',
  instrucciones: [
    'Coloca la cámara de lado, a la altura del suelo, a unos 2-3 metros.',
    'El lado elegido debe mirar a la cámara: hombro, codo, muñeca, cadera y tobillo visibles.',
    'Encuadra el cuerpo entero, de la cabeza a los pies.',
    'Empieza en plancha con los brazos extendidos.',
  ],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Ponte en plancha con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el cuerpo entero',
  mensajePerdida: 'Seguimiento perdido. Muestra el brazo y vuelve arriba en plancha.',
  crearSesion() {
    const estado = crearEstadoFlexiones();
    return {
      analizar(p) {
        const r = analizarFlexiones(estado, obligatorio(p, 'hombro'), obligatorio(p, 'codo'), obligatorio(p, 'muneca'),
          p.cadera ?? null, p.tobillo ?? null);
        return { repeticiones: r.repeticiones, fase: r.fase,
          metricas: [{ etiqueta: 'Fase', valor: r.fase }, { etiqueta: 'Ángulo del codo', valor: grados(r.anguloCodo) },
            { etiqueta: 'Hombro-cadera-tobillo', valor: grados(r.anguloCadera) }],
          feedbackMovimiento: r.feedbackMovimiento,
          avisos: [{ etiqueta: 'Cadera', texto: r.feedbackCadera }],
          intentoFinalizado: r.intentoFinalizado, destacar: r.cambioFase || r.intentoFinalizado };
      },
      interrumpir: () => interrumpirFlexiones(estado),
      historial: () => estado.historial.map(r => ({ numero: r.numero, resultado: r.resultado, registro: r,
        detalles: [`Ángulo mínimo del codo: ${grados(r.anguloMinimo)}`,
          `Desviación máxima de la cadera: ${grados(r.desviacionCaderaMaxima)}`
            + (r.direccionCadera ? ` (${r.direccionCadera})` : '')] })),
      resumen() {
        const s = calcularResumenSesionFlexiones(estado.historial);
        return { total: s.total, correctas: s.correctas, porcentajeCorrectas: s.porcentajeCorrectas,
          errorMasFrecuente: s.errorMasFrecuente,
          metricas: [{ etiqueta: 'Cadera caída o levantada', valor: s.caderaIncorrecta },
            { etiqueta: 'Bajada insuficiente', valor: s.bajadaInsuficiente },
            { etiqueta: 'Recorridos completos', valor: s.completas }, { etiqueta: 'No evaluadas', valor: s.noEvaluadas }] };
      },
    };
  },
};

// ==================================================
// ZANCADA (vista lateral, pierna delantera)
// ==================================================
const ADAPTADOR_ZANCADA: AdaptadorEjercicio = {
  id: 'zancada', nombre: 'zancada',
  puntos: lado => LANDMARKS_ZANCADA[lado],
  obligatorios: ['cadera', 'rodilla', 'tobillo'],
  conexiones: [['hombro', 'cadera'], ['cadera', 'rodilla'], ['rodilla', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la zancada.',
  instrucciones: [
    'Coloca la cámara de lado, a la altura de la cadera, a unos 2-3 metros.',
    'El lado elegido es el de la pierna delantera: ponla hacia la cámara.',
    'Mantén visibles hombro, cadera, rodilla y tobillo de esa pierna durante todo el movimiento.',
    'Empieza de pie, con la pierna delantera extendida.',
  ],
  valorDetalle: lado => `Pierna delantera: ${lado}`,
  mensajeCuentaAtras: 'Ponte de pie en posición de zancada. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado con la pierna delantera hacia la cámara',
  mensajePerdida: 'Seguimiento perdido. Muestra la pierna delantera y ponte de pie.',
  crearSesion() {
    const estado = crearEstadoZancada();
    return {
      analizar(p) {
        const r = analizarZancada(estado, p.hombro ?? null, obligatorio(p, 'cadera'), obligatorio(p, 'rodilla'), obligatorio(p, 'tobillo'));
        return { repeticiones: r.repeticiones, fase: r.fase,
          metricas: [{ etiqueta: 'Fase', valor: r.fase }, { etiqueta: 'Rodilla delantera', valor: grados(r.anguloRodilla) },
            { etiqueta: 'Inclinación del tronco', valor: grados(r.inclinacionTronco) }],
          feedbackMovimiento: r.feedbackMovimiento, avisos: [{ etiqueta: 'Tronco', texto: r.feedbackTronco }],
          intentoFinalizado: r.intentoFinalizado, destacar: r.cambioFase || r.intentoFinalizado };
      },
      interrumpir: () => interrumpirZancada(estado),
      historial: () => estado.historial.map(r => ({ numero: r.numero, resultado: r.resultado, registro: r,
        detalles: [`Ángulo mínimo de la rodilla: ${grados(r.anguloMinimo)}`,
          `Inclinación máxima del tronco: ${grados(r.inclinacionTroncoMaxima)}`] })),
      resumen() {
        const s = calcularResumenSesionZancada(estado.historial);
        return { total: s.total, correctas: s.correctas, porcentajeCorrectas: s.porcentajeCorrectas,
          errorMasFrecuente: s.errorMasFrecuente,
          metricas: [{ etiqueta: 'Profundidad insuficiente', valor: s.profundidadInsuficiente },
            { etiqueta: 'Inclinación del tronco', valor: s.inclinacionTronco },
            { etiqueta: 'Recorridos completos', valor: s.completas }, { etiqueta: 'No evaluadas', valor: s.noEvaluadas }] };
      },
    };
  },
};

// ==================================================
// ELEVACIONES LATERALES (vista frontal, bilateral: el lado elegido no se usa)
// ==================================================
const L = LANDMARKS_ELEVACIONES;
const ADAPTADOR_ELEVACIONES: AdaptadorEjercicio = {
  id: 'elevaciones-laterales', nombre: 'elevaciones laterales',
  puntos: () => ({ hombroIzquierdo: L.izquierdo.hombro, codoIzquierdo: L.izquierdo.codo, caderaIzquierda: L.izquierdo.cadera,
    hombroDerecho: L.derecho.hombro, codoDerecho: L.derecho.codo, caderaDerecha: L.derecho.cadera }),
  obligatorios: ['hombroIzquierdo', 'codoIzquierdo', 'caderaIzquierda', 'hombroDerecho', 'codoDerecho', 'caderaDerecha'],
  conexiones: [['caderaIzquierda', 'hombroIzquierdo'], ['hombroIzquierdo', 'codoIzquierdo'],
    ['caderaDerecha', 'hombroDerecho'], ['hombroDerecho', 'codoDerecho'], ['hombroIzquierdo', 'hombroDerecho']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de las elevaciones laterales.',
  instrucciones: [
    'Colócate de frente a la cámara, de pie, a unos 2 metros.',
    'Mantén visibles los dos hombros, codos y caderas.',
    'Deja espacio a los lados para los brazos extendidos.',
    'Sube los brazos por los lados (no hacia delante): de frente, una elevación hacia delante parece más baja.',
    'Empieza con los dos brazos junto al cuerpo.',
  ],
  valorDetalle: () => 'Bilateral',
  mensajeCuentaAtras: 'Mantén los dos brazos junto al cuerpo. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de frente y muestra los dos brazos y la cadera',
  mensajePerdida: 'Seguimiento perdido. Muestra los dos brazos y bájalos.',
  crearSesion() {
    const estado = crearEstadoElevaciones();
    return {
      analizar(p) {
        const r = analizarElevacionesLaterales(estado, obligatorio(p, 'hombroIzquierdo'), obligatorio(p, 'codoIzquierdo'),
          obligatorio(p, 'caderaIzquierda'), obligatorio(p, 'hombroDerecho'), obligatorio(p, 'codoDerecho'), obligatorio(p, 'caderaDerecha'));
        return { repeticiones: r.repeticiones, fase: r.fase,
          metricas: [{ etiqueta: 'Fase', valor: r.fase }, { etiqueta: 'Brazo izquierdo', valor: grados(r.anguloIzquierdo) },
            { etiqueta: 'Brazo derecho', valor: grados(r.anguloDerecho) }, { etiqueta: 'Diferencia', valor: grados(r.diferenciaAngular) }],
          feedbackMovimiento: r.feedbackMovimiento,
          avisos: [{ etiqueta: 'Altura', texto: r.feedbackAltura }, { etiqueta: 'Simetría', texto: r.feedbackSimetria }],
          intentoFinalizado: r.intentoFinalizado, destacar: r.cambioFase || r.intentoFinalizado };
      },
      interrumpir: () => interrumpirElevaciones(estado),
      historial: () => estado.historial.map(r => ({ numero: r.numero, resultado: r.resultado, registro: r,
        detalles: [`Altura máxima: izquierdo ${grados(r.maxIzquierdo)} · derecho ${grados(r.maxDerecho)}`,
          `Diferencia media: ${grados(r.diferenciaMedia)} · máxima: ${grados(r.diferenciaMaxima)}`,
          `Descompensado: ${Math.round(r.porcentajeDescompensado)} %`] })),
      resumen() {
        const s = calcularResumenSesionElevaciones(estado.historial);
        return { total: s.total, correctas: s.correctas, porcentajeCorrectas: s.porcentajeCorrectas,
          errorMasFrecuente: s.errorMasFrecuente,
          metricas: [{ etiqueta: 'Por encima del hombro', valor: s.porEncimaHombro },
            { etiqueta: 'Descompensadas', valor: s.descompensadas },
            { etiqueta: 'Recorridos completos', valor: s.completas }, { etiqueta: 'Intentos incompletos', valor: s.incompletas }] };
      },
    };
  },
};

// ==================================================
// SENTADILLA FRONTAL (vista frontal, bilateral: el lado elegido no se usa)
// ==================================================
const SF = LANDMARKS_SENTADILLA_FRONTAL;
// Muestra un número con dos decimales (altura relativa y ratio de rodillas no son grados).
function decimal(valor: number | null): string {
  return valor === null || !Number.isFinite(valor) ? '—' : valor.toFixed(2);
}
const ADAPTADOR_SENTADILLA_FRONTAL: AdaptadorEjercicio = {
  id: 'sentadilla-frontal', nombre: 'sentadilla frontal',
  puntos: () => ({ caderaIzquierda: SF.izquierdo.cadera, rodillaIzquierda: SF.izquierdo.rodilla, tobilloIzquierdo: SF.izquierdo.tobillo,
    caderaDerecha: SF.derecho.cadera, rodillaDerecha: SF.derecho.rodilla, tobilloDerecho: SF.derecho.tobillo }),
  obligatorios: ['caderaIzquierda', 'rodillaIzquierda', 'tobilloIzquierdo', 'caderaDerecha', 'rodillaDerecha', 'tobilloDerecho'],
  conexiones: [['caderaIzquierda', 'rodillaIzquierda'], ['rodillaIzquierda', 'tobilloIzquierdo'],
    ['caderaDerecha', 'rodillaDerecha'], ['rodillaDerecha', 'tobilloDerecho'], ['caderaIzquierda', 'caderaDerecha']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la sentadilla frontal.',
  instrucciones: [
    'Colócate de frente a la cámara, con la cámara a la altura de la cadera, a unos 2-3 metros.',
    'Mantén visibles las dos caderas, rodillas y tobillos durante todo el movimiento.',
    'Separa los pies al menos al ancho de las caderas.',
    'Empieza de pie. Para la profundidad y el tronco, usa también la sentadilla de lado.',
  ],
  valorDetalle: () => 'Bilateral',
  mensajeCuentaAtras: 'Ponte de pie de frente a la cámara. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de frente y muestra las dos piernas',
  mensajePerdida: 'Seguimiento perdido. Muestra las dos piernas y ponte de pie.',
  crearSesion() {
    const estado = crearEstadoSentadillaFrontal();
    return {
      analizar(p) {
        const r = analizarSentadillaFrontal(estado, obligatorio(p, 'caderaIzquierda'), obligatorio(p, 'rodillaIzquierda'),
          obligatorio(p, 'tobilloIzquierdo'), obligatorio(p, 'caderaDerecha'), obligatorio(p, 'rodillaDerecha'), obligatorio(p, 'tobilloDerecho'));
        return { repeticiones: r.repeticiones, fase: r.fase,
          metricas: [{ etiqueta: 'Fase', valor: r.fase }, { etiqueta: 'Altura de la cadera', valor: decimal(r.alturaRelativa) },
            { etiqueta: 'Rodillas / tobillos', valor: decimal(r.ratioRodillas) }],
          feedbackMovimiento: r.feedbackMovimiento, avisos: [{ etiqueta: 'Rodillas', texto: r.feedbackValgo }],
          intentoFinalizado: r.intentoFinalizado, destacar: r.cambioFase || r.intentoFinalizado };
      },
      interrumpir: () => interrumpirSentadillaFrontal(estado),
      historial: () => estado.historial.map(r => ({ numero: r.numero, resultado: r.resultado, registro: r,
        detalles: [`Altura mínima de la cadera: ${decimal(r.alturaMinima)} (1 = de pie, 0 = muslo paralelo)`,
          `Ratio mínimo rodillas / tobillos: ${decimal(r.ratioRodillasMinimo)}`] })),
      resumen() {
        const s = calcularResumenSesionSentadillaFrontal(estado.historial);
        return { total: s.total, correctas: s.correctas, porcentajeCorrectas: s.porcentajeCorrectas,
          errorMasFrecuente: s.errorMasFrecuente,
          metricas: [{ etiqueta: 'Rodillas hacia dentro', valor: s.valgo },
            { etiqueta: 'Profundidad insuficiente', valor: s.profundidadInsuficiente },
            { etiqueta: 'Recorridos completos', valor: s.completas }, { etiqueta: 'No evaluadas', valor: s.noEvaluadas }] };
      },
    };
  },
};

// ==================================================
// ADAPTADOR GENÉRICO PARA LOS EJERCICIOS DEL MOTOR COMÚN (Push / Pull / Legs nuevos)
// ==================================================
// La definición (src/ejercicios/) dice cómo se analiza; la vista dice qué puntos usar y qué textos mostrar.
export interface VistaEjercicio {
  nombre: string; puntos(lado: Lado): Record<string, number>; obligatorios: string[]; conexiones: [string, string][];
  introduccion: string; instrucciones: string[]; valorDetalle(lado: Lado): string;
  mensajeCuentaAtras: string; mensajeInicial: string;
}
// Nombre de cada fase en pantalla.
const NOMBRE_FASE = { reposo: 'reposo', moviendo: 'en movimiento', objetivo: 'objetivo alcanzado' } as const;
// Formatea una medida según su unidad: grados, porcentaje o proporción con dos decimales.
function formatear(valor: number | null | undefined, unidad: string): string {
  if (valor === null || valor === undefined || !Number.isFinite(valor)) return '—';
  if (unidad === '°') return `${Math.round(valor)}°`;
  if (unidad === '%') return `${Math.round(valor)} %`;
  return valor.toFixed(2);
}
export function adaptadorDesdeDefinicion(d: DefinicionEjercicio, v: VistaEjercicio): AdaptadorEjercicio {
  return {
    id: d.id, nombre: v.nombre, puntos: v.puntos, obligatorios: v.obligatorios, conexiones: v.conexiones,
    introduccion: v.introduccion, instrucciones: v.instrucciones, valorDetalle: v.valorDetalle,
    mensajeCuentaAtras: v.mensajeCuentaAtras, mensajeInicial: v.mensajeInicial, mensajePerdida: d.textos.perdida,
    crearSesion() {
      const estado = crearEstadoEjercicio(d);
      return {
        analizar(p) {
          const r = analizarEjercicio(d, estado, p);
          return { repeticiones: r.repeticiones, fase: NOMBRE_FASE[r.fase],
            metricas: [{ etiqueta: 'Fase', valor: NOMBRE_FASE[r.fase] },
              { etiqueta: d.principal.etiqueta, valor: formatear(r.principal, d.principal.unidad) },
              ...d.reglas.map(regla => ({ etiqueta: regla.etiqueta, valor: formatear(r.valores[regla.id], regla.unidad) }))],
            feedbackMovimiento: r.feedbackMovimiento, avisos: r.avisos,
            intentoFinalizado: r.intentoFinalizado, destacar: r.cambioFase || r.intentoFinalizado };
        },
        interrumpir: () => interrumpirEjercicio(d, estado),
        historial: () => estado.historial.map(r => ({ numero: r.numero, resultado: r.resultado, registro: r,
          detalles: [`${d.principal.etiqueta} (extremo): ${formatear(r.extremoPrincipal, d.principal.unidad)}`,
            ...d.reglas.map(regla => `${regla.etiqueta}: ${formatear(r.medidas[regla.id], regla.tipo === 'porcentaje' ? '%' : regla.unidad)}`)] })),
        resumen() {
          const s = calcularResumenEjercicio(d, estado.historial);
          return { total: s.total, correctas: s.correctas, porcentajeCorrectas: s.porcentajeCorrectas,
            errorMasFrecuente: s.errorMasFrecuente,
            metricas: [{ etiqueta: d.textoRecorrido, valor: s.incompletas },
              ...d.reglas.map(regla => ({ etiqueta: regla.texto, valor: s.porRegla[regla.id] })),
              { etiqueta: 'Recorridos completos', valor: s.completas }, { etiqueta: 'No evaluadas', valor: s.noEvaluadas }] };
        },
      };
    },
  };
}

// EXTENSIÓN DE TRÍCEPS (lateral)
const ADAPTADOR_EXTENSION_TRICEPS = adaptadorDesdeDefinicion(DEFINICION_EXTENSION_TRICEPS, {
  nombre: 'extensión de tríceps', puntos: lado => LANDMARKS_EXTENSION_TRICEPS[lado],
  obligatorios: ['hombro', 'codo', 'muneca'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la extensión de tríceps.',
  instrucciones: ['Coloca la cámara de lado, a la altura del pecho, a unos 2 metros.',
    'El brazo que trabaja debe mirar a la cámara: hombro, codo, muñeca y cadera visibles.',
    'Deja espacio por encima de la cabeza para el brazo extendido.',
    'Empieza con el brazo extendido por encima de la cabeza.'],
  valorDetalle: lado => `Brazo ${lado}`,
  mensajeCuentaAtras: 'Extiende el brazo por encima de la cabeza. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// ELEVACIONES FRONTALES (lateral)
const ADAPTADOR_ELEVACIONES_FRONTALES = adaptadorDesdeDefinicion(DEFINICION_ELEVACIONES_FRONTALES, {
  nombre: 'elevaciones frontales', puntos: lado => LANDMARKS_ELEVACIONES_FRONTALES[lado],
  obligatorios: ['hombro', 'codo', 'cadera'],
  conexiones: [['cadera', 'hombro'], ['hombro', 'codo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de las elevaciones frontales.',
  instrucciones: ['Coloca la cámara de lado, a la altura del pecho, a unos 2 metros.',
    'El brazo que trabaja debe mirar a la cámara: hombro, codo y cadera visibles.',
    'Deja espacio por delante para el brazo extendido.',
    'Empieza de pie con el brazo junto al cuerpo.'],
  valorDetalle: lado => `Brazo ${lado}`,
  mensajeCuentaAtras: 'Baja el brazo junto al cuerpo. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// PATADA DE TRÍCEPS (lateral)
const ADAPTADOR_PATADA_TRICEPS = adaptadorDesdeDefinicion(DEFINICION_PATADA_TRICEPS, {
  nombre: 'patada de tríceps', puntos: lado => LANDMARKS_PATADA_TRICEPS[lado],
  obligatorios: ['hombro', 'codo', 'muneca'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la patada de tríceps.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la cadera, a unos 2 metros.',
    'El brazo que trabaja debe mirar a la cámara: hombro, codo, muñeca y cadera visibles.',
    'Inclina el tronco hacia delante (apoyado en un banco si quieres) con el brazo pegado al cuerpo.',
    'Empieza con el codo flexionado.'],
  valorDetalle: lado => `Brazo ${lado}`,
  mensajeCuentaAtras: 'Inclina el tronco y flexiona el codo. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// FONDOS EN PARALELAS (lateral)
const ADAPTADOR_FONDOS = adaptadorDesdeDefinicion(DEFINICION_FONDOS, {
  nombre: 'fondos', puntos: lado => LANDMARKS_FONDOS[lado],
  obligatorios: ['hombro', 'codo', 'muneca'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de los fondos.',
  instrucciones: ['Coloca la cámara de lado, a la altura de las paralelas, a unos 2-3 metros.',
    'El lado elegido debe mirar a la cámara: hombro, codo, muñeca y cadera visibles.',
    'Comprueba que las barras no tapan el codo.',
    'Empieza arriba, con los brazos extendidos.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Sujétate arriba con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// FLEXIONES EN PICA (lateral)
const ADAPTADOR_FLEXIONES_PICA = adaptadorDesdeDefinicion(DEFINICION_FLEXIONES_PICA, {
  nombre: 'flexiones en pica', puntos: lado => LANDMARKS_FLEXIONES_PICA[lado],
  obligatorios: ['hombro', 'codo', 'muneca'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera'], ['cadera', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de las flexiones en pica.',
  instrucciones: ['Coloca la cámara de lado, a la altura del suelo, a unos 2-3 metros.',
    'El lado elegido debe mirar a la cámara: hombro, codo, muñeca, cadera y tobillo visibles.',
    'Encuadra el cuerpo entero, de las manos a los pies.',
    'Empieza en V, con la cadera alta y los brazos extendidos.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Ponte en V con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el cuerpo entero',
});

// REMO INCLINADO CON BARRA (lateral)
const ADAPTADOR_REMO_BARRA = adaptadorDesdeDefinicion(DEFINICION_REMO_BARRA, {
  nombre: 'remo con barra', puntos: lado => LANDMARKS_REMO[lado],
  obligatorios: ['hombro', 'codo', 'muneca', 'cadera'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del remo con barra.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la cadera, a unos 2-3 metros.',
    'El lado elegido debe mirar a la cámara: hombro, codo, muñeca y cadera visibles.',
    'Inclina el tronco hacia delante con las rodillas algo flexionadas.',
    'Empieza con los brazos extendidos sujetando la barra.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Inclina el tronco con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// REMO CON MANCUERNA A UNA MANO (lateral)
const ADAPTADOR_REMO_MANCUERNA = adaptadorDesdeDefinicion(DEFINICION_REMO_MANCUERNA, {
  nombre: 'remo con mancuerna', puntos: lado => LANDMARKS_REMO[lado],
  obligatorios: ['hombro', 'codo', 'muneca', 'cadera'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del remo con mancuerna.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la cadera, a unos 2 metros.',
    'El brazo que trabaja debe mirar a la cámara: hombro, codo, muñeca y cadera visibles.',
    'Apoya la otra mano y rodilla en un banco, con el tronco inclinado.',
    'Empieza con el brazo extendido sujetando la mancuerna.'],
  valorDetalle: lado => `Brazo ${lado}`,
  mensajeCuentaAtras: 'Apóyate en el banco con el brazo extendido. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el brazo y la cadera',
});

// DOMINADAS (frontal, los dos brazos)
const ADAPTADOR_DOMINADAS = adaptadorDesdeDefinicion(DEFINICION_DOMINADAS, {
  nombre: 'dominadas', puntos: lado => LANDMARKS_DOMINADAS[lado],
  obligatorios: ['hombroIzquierdo', 'codoIzquierdo', 'munecaIzquierda', 'hombroDerecho', 'codoDerecho', 'munecaDerecha'],
  conexiones: [['hombroIzquierdo', 'hombroDerecho'], ['hombroIzquierdo', 'codoIzquierdo'], ['codoIzquierdo', 'munecaIzquierda'],
    ['hombroDerecho', 'codoDerecho'], ['codoDerecho', 'munecaDerecha']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de las dominadas.',
  instrucciones: ['Coloca la cámara de frente, a unos 2-3 metros, apuntando a la barra.',
    'Deben verse la barra, las manos, los codos, los hombros y la cara.',
    'Cuélgate con los brazos extendidos antes de empezar.'],
  valorDetalle: () => 'Ambos brazos',
  mensajeCuentaAtras: 'Cuélgate de la barra con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de frente y muestra los brazos y la cara',
});

// REMO INVERTIDO (lateral)
const ADAPTADOR_REMO_INVERTIDO = adaptadorDesdeDefinicion(DEFINICION_REMO_INVERTIDO, {
  nombre: 'remo invertido', puntos: lado => LANDMARKS_REMO_INVERTIDO[lado],
  obligatorios: ['hombro', 'codo', 'muneca', 'cadera'],
  conexiones: [['hombro', 'codo'], ['codo', 'muneca'], ['hombro', 'cadera'], ['cadera', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del remo invertido.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la barra baja, a unos 2-3 metros.',
    'El lado elegido debe mirar a la cámara: encuadra el cuerpo entero, de las manos a los pies.',
    'Cuélgate bajo la barra con el cuerpo recto y los brazos extendidos.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Cuélgate bajo la barra con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el cuerpo entero',
});

// JALÓN AL PECHO (frontal, los dos brazos)
const ADAPTADOR_JALON_PECHO = adaptadorDesdeDefinicion(DEFINICION_JALON_PECHO, {
  nombre: 'jalón al pecho', puntos: lado => LANDMARKS_JALON_PECHO[lado],
  obligatorios: ['hombroIzquierdo', 'codoIzquierdo', 'munecaIzquierda', 'hombroDerecho', 'codoDerecho', 'munecaDerecha'],
  conexiones: [['hombroIzquierdo', 'hombroDerecho'], ['hombroIzquierdo', 'codoIzquierdo'], ['codoIzquierdo', 'munecaIzquierda'],
    ['hombroDerecho', 'codoDerecho'], ['codoDerecho', 'munecaDerecha']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del jalón al pecho.',
  instrucciones: ['Coloca la cámara de frente a la máquina, a unos 2-3 metros.',
    'Deben verse las manos, los codos y los hombros en todo el movimiento.',
    'Empieza sujetando la barra arriba con los brazos extendidos.'],
  valorDetalle: () => 'Ambos brazos',
  mensajeCuentaAtras: 'Sujeta la barra arriba con los brazos extendidos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de frente y muestra los dos brazos',
});

// SENTADILLA BÚLGARA (lateral, pierna delantera)
const ADAPTADOR_SENTADILLA_BULGARA = adaptadorDesdeDefinicion(DEFINICION_SENTADILLA_BULGARA, {
  nombre: 'sentadilla búlgara', puntos: lado => LANDMARKS_SENTADILLA_BULGARA[lado],
  obligatorios: ['cadera', 'rodilla', 'tobillo'],
  conexiones: [['hombro', 'cadera'], ['cadera', 'rodilla'], ['rodilla', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la sentadilla búlgara.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la cadera, a unos 2-3 metros.',
    'La pierna delantera debe mirar a la cámara: hombro, cadera, rodilla y tobillo visibles.',
    'Apoya el pie trasero en un banco y empieza de pie.'],
  valorDetalle: lado => `Pierna delantera ${lado}`,
  mensajeCuentaAtras: 'Ponte de pie con el pie trasero en el banco. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra la pierna delantera',
});

// PESO MUERTO RUMANO (lateral)
const ADAPTADOR_PESO_MUERTO_RUMANO = adaptadorDesdeDefinicion(DEFINICION_PESO_MUERTO_RUMANO, {
  nombre: 'peso muerto rumano', puntos: lado => LANDMARKS_PESO_MUERTO_RUMANO[lado],
  obligatorios: ['hombro', 'cadera', 'rodilla', 'tobillo'],
  conexiones: [['hombro', 'cadera'], ['cadera', 'rodilla'], ['rodilla', 'tobillo'], ['hombro', 'muneca']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del peso muerto rumano.',
  instrucciones: ['Coloca la cámara de lado, a la altura de la cadera, a unos 2-3 metros.',
    'Encuadra el cuerpo entero: hombro, muñeca, cadera, rodilla y tobillo visibles.',
    'Empieza de pie con la barra o las mancuernas delante de los muslos.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Ponte de pie con la barra en las manos. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra el cuerpo entero',
});

// HIP THRUST (lateral)
const ADAPTADOR_HIP_THRUST = adaptadorDesdeDefinicion(DEFINICION_HIP_THRUST, {
  nombre: 'hip thrust', puntos: lado => LANDMARKS_HIP_THRUST[lado],
  obligatorios: ['hombro', 'cadera', 'rodilla'],
  conexiones: [['hombro', 'cadera'], ['cadera', 'rodilla'], ['rodilla', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del hip thrust.',
  instrucciones: ['Coloca la cámara de lado, a la altura del banco, a unos 2 metros.',
    'Encuadra del hombro al pie: hombro, cadera, rodilla y tobillo visibles.',
    'Apoya la espalda alta en el banco y empieza con la cadera abajo.'],
  valorDetalle: lado => `Lado ${lado}`,
  mensajeCuentaAtras: 'Apoya la espalda en el banco con la cadera abajo. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra del hombro al pie',
});

// STEP-UP (lateral, pierna del cajón)
const ADAPTADOR_STEP_UP = adaptadorDesdeDefinicion(DEFINICION_STEP_UP, {
  nombre: 'step-up', puntos: lado => LANDMARKS_STEP_UP[lado],
  obligatorios: ['cadera', 'rodilla', 'tobillo'],
  conexiones: [['hombro', 'cadera'], ['cadera', 'rodilla'], ['rodilla', 'tobillo']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis del step-up.',
  instrucciones: ['Coloca la cámara de lado, a la altura del cajón, a unos 2-3 metros.',
    'La pierna del cajón debe mirar a la cámara: hombro, cadera, rodilla y tobillo visibles.',
    'Apoya el pie en el cajón y mantenlo ahí durante la serie.'],
  valorDetalle: lado => `Pierna ${lado}`,
  mensajeCuentaAtras: 'Apoya el pie en el cajón. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra la pierna del cajón',
});

// ELEVACIÓN DE TALONES (lateral)
const ADAPTADOR_ELEVACION_TALONES = adaptadorDesdeDefinicion(DEFINICION_ELEVACION_TALONES, {
  nombre: 'elevación de talones', puntos: lado => LANDMARKS_ELEVACION_TALONES[lado],
  obligatorios: ['rodilla', 'tobillo', 'talon', 'puntaPie'],
  conexiones: [['cadera', 'rodilla'], ['rodilla', 'tobillo'], ['tobillo', 'talon'], ['talon', 'puntaPie']],
  introduccion: 'Colócate correctamente antes de iniciar el análisis de la elevación de talones.',
  instrucciones: ['Coloca la cámara de lado, a la altura de las rodillas, a unos 2 metros.',
    'El pie debe verse de lado: rodilla, tobillo, talón y punta visibles.',
    'Empieza de pie con los pies apoyados en el suelo.'],
  valorDetalle: lado => `Pie ${lado}`,
  mensajeCuentaAtras: 'Ponte de pie con los pies apoyados. El análisis comenzará al terminar la cuenta atrás.',
  mensajeInicial: 'Colócate de lado y muestra la pierna y el pie',
});

// Lista de adaptadores por ejercicio. Solo contiene los ejercicios nuevos.
export const ADAPTADORES: Partial<Record<EjercicioId, AdaptadorEjercicio>> = {
  flexiones: ADAPTADOR_FLEXIONES,
  zancada: ADAPTADOR_ZANCADA,
  'elevaciones-laterales': ADAPTADOR_ELEVACIONES,
  'sentadilla-frontal': ADAPTADOR_SENTADILLA_FRONTAL,
  'extension-triceps': ADAPTADOR_EXTENSION_TRICEPS,
  'elevaciones-frontales': ADAPTADOR_ELEVACIONES_FRONTALES,
  'patada-triceps': ADAPTADOR_PATADA_TRICEPS,
  'fondos': ADAPTADOR_FONDOS,
  'flexiones-pica': ADAPTADOR_FLEXIONES_PICA,
  'remo-barra': ADAPTADOR_REMO_BARRA,
  'remo-mancuerna': ADAPTADOR_REMO_MANCUERNA,
  'dominadas': ADAPTADOR_DOMINADAS,
  'remo-invertido': ADAPTADOR_REMO_INVERTIDO,
  'jalon-pecho': ADAPTADOR_JALON_PECHO,
  'sentadilla-bulgara': ADAPTADOR_SENTADILLA_BULGARA,
  'peso-muerto-rumano': ADAPTADOR_PESO_MUERTO_RUMANO,
  'hip-thrust': ADAPTADOR_HIP_THRUST,
  'step-up': ADAPTADOR_STEP_UP,
  'elevacion-talones': ADAPTADOR_ELEVACION_TALONES,
};

// ==================================================
// PUNTOS Y ESQUELETO (comunes a cámara y vídeo)
// ==================================================
// Lee de los 33 puntos de MediaPipe los que necesita el ejercicio, comprueba su visibilidad (>= 0,7, dentro de
// la imagen) y los pasa a píxeles del canvas. Los no válidos quedan en null; faltaObligatorio indica si se ha
// perdido alguno imprescindible (entonces hay que interrumpir el intento).
export function extraerPuntos(landmarks: PuntoPose[] | undefined, adaptador: AdaptadorEjercicio, lado: Lado,
  canvas: HTMLCanvasElement): { puntos: PuntosPixel; faltaObligatorio: boolean } {
  const puntos: PuntosPixel = {};
  for (const [nombre, indice] of Object.entries(adaptador.puntos(lado))) {
    const punto = landmarks?.[indice];
    puntos[nombre] = punto && esLandmarkValido(punto) ? convertirAPixeles(punto, canvas) : null;
  }
  return { puntos, faltaObligatorio: adaptador.obligatorios.some(nombre => puntos[nombre] === null) };
}
// Dibuja las líneas y los puntos del ejercicio que estén disponibles (en verde si hay que destacar).
export function dibujarEsqueleto(contexto: CanvasRenderingContext2D, adaptador: AdaptadorEjercicio,
  puntos: PuntosPixel, verde: boolean) {
  for (const [a, b] of adaptador.conexiones) {
    const inicio = puntos[a], fin = puntos[b];
    if (inicio && fin) dibujarConexion(contexto, inicio, fin, verde);
  }
  for (const punto of Object.values(puntos)) if (punto) dibujarLandmark(contexto, punto, verde);
}
