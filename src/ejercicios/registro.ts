// FUNCIONES COMUNES A LOS TRES EJERCICIOS: validar puntos, medir distancias y ángulos, y registrar intentos.
import { CALIDAD } from './parametros';
import type { EjercicioId } from './tipos';
// Un punto tal como lo usa el análisis: coordenadas en píxeles y la visibilidad que da MediaPipe (0 a 1).
export interface PuntoAnalisis { x: number; y: number; visibility?: number }
// Datos mínimos que guarda cada intento, sea del ejercicio que sea (lo que luego se ve en el historial).
export interface RegistroIntento {
  ejercicio: EjercicioId; intento: number; numeroRepeticion: number | null;
  recorridoCompleto: boolean; evaluacionCompleta: boolean; noEvaluados: string[];
  condiciones: Record<string, number | boolean | string | null>;
}
// Un punto es válido si sus coordenadas son números reales y su visibilidad llega al mínimo (0,7).
// Si no es válido, ese fotograma no se usa para calcular.
export function puntoValido(p: PuntoAnalisis | null | undefined): p is PuntoAnalisis {
  return !!p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    (p.visibility === undefined || (Number.isFinite(p.visibility) && p.visibility >= CALIDAD.visibilidadMinima));
}
// Distancia euclídea entre dos puntos (Pitágoras con Math.hypot).
export function distancia(a: PuntoAnalisis, b: PuntoAnalisis): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
// ÁNGULO EN EL VÉRTICE b (por ejemplo, el codo entre hombro y muñeca).
// 1) Si algún punto no es válido o dos puntos coinciden, devuelve NaN (no se puede medir).
// 2) atan2 da la dirección de cada vector (b->c y b->a); se restan, valor absoluto y se pasa a grados.
// 3) Si sale más de 180, se usa 360 - grados para quedarse con el ángulo interior (0 a 180).
export function angulo(a: PuntoAnalisis, b: PuntoAnalisis, c: PuntoAnalisis): number {
  if (![a, b, c].every(puntoValido) || distancia(a, b) <= CALIDAD.segmentoMinimo || distancia(b, c) <= CALIDAD.segmentoMinimo) return NaN;
  const grados = Math.abs(Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x)) * 180 / Math.PI;
  return grados > 180 ? 360 - grados : grados;
}
// Un evento por intento; activar con ?debugVisionFit=1, sin panel permanente.
export function depurarIntento(registro: RegistroIntento & { resultado: string }): void {
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debugVisionFit') === '1') console.debug('[Visión Fit: intento]', registro);
}
// Devuelve el error que más se repite en la sesión (si empatan, los une con " / "); si no hay ninguno, "Ninguno destacado".
export function errorPrincipal(errores: [string, number][]): string {
  const maximo = Math.max(0, ...errores.map(([, total]) => total));
  return maximo === 0 ? 'Ninguno destacado' : errores.filter(([, total]) => total === maximo).map(([nombre]) => nombre).join(' / ');
}
