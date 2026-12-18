// REMO INCLINADO (vista lateral, tronco inclinado hacia delante). Grupo: tirón.
// Conteo con el ángulo del codo (hombro-codo-muñeca): brazo colgando extendido = reposo, se tira del peso hacia la
// cadera (codo flexionado) y cuenta al volver a extender.
// Postura para empezar: tronco inclinado al menos 30º respecto a la vertical (si no, sería un curl de pie).
// Aviso:
// - El tronco se levanta: la inclinación del tronco baja más de 15º respecto al reposo durante 3 fotogramas
//   seguidos (se usa el cuerpo para subir el peso).
// La misma función sirve para el remo con barra y con mancuerna: en 2D se miden igual; cada uno tiene sus
// parámetros para calibrarlos por separado. La rotación del tronco (típica del remo a una mano) no se puede medir
// de lado porque va hacia la cámara.
// UMBRALES PROVISIONALES (a calibrar): PARAMETROS_REMO_BARRA y PARAMETROS_REMO_MANCUERNA en parametros.ts.
import { PARAMETROS_REMO_BARRA, PARAMETROS_REMO_MANCUERNA } from './parametros';
import { anguloPuntos, inclinacionTronco } from './motorEjercicio';
import type { DefinicionEjercicio, UmbralesConteo } from './motorEjercicio';
import type { EjercicioId } from './tipos';

// Parámetros que necesita cualquier remo.
interface ParametrosRemo { conteo: UmbralesConteo; inclinacionMinimaTronco: number; subidaMaximaTronco: number; framesErrorConsecutivos: number }

// Crea la definición de un remo con sus parámetros.
export function crearDefinicionRemo(id: EjercicioId, P: ParametrosRemo): DefinicionEjercicio {
  return {
    id,
    principal: { etiqueta: 'Ángulo del codo', unidad: '°', sentido: 'baja', medir: p => anguloPuntos(p, 'hombro', 'codo', 'muneca') },
    umbrales: P.conteo,
    textoRecorrido: 'Recorrido corto',
    postura: { cumple: p => (inclinacionTronco(p) ?? 0) >= P.inclinacionMinimaTronco, texto: 'Inclina el tronco hacia delante' },
    // En reposo se guarda la inclinación del tronco para saber si luego se levanta.
    referencias: p => ({ tronco: inclinacionTronco(p) }),
    reglas: [
      { tipo: 'persistente', id: 'tronco', texto: 'El tronco se levanta', etiqueta: 'Tronco', unidad: '°', extremo: 'max',
        medir: (p, ref) => { const t = inclinacionTronco(p); return t === null || ref.tronco === null ? null : ref.tronco - t; },
        supera: v => v > P.subidaMaximaTronco, frames: P.framesErrorConsecutivos,
        textoNoEvaluado: 'Tronco sin referencia', consejo: 'No levantes el tronco para subir el peso', textoBien: 'Tronco estable' },
    ],
    textos: { preparar: 'Inclina el tronco con el brazo extendido', empezar: 'Tira del peso hacia la cadera',
      moviendo: 'Sigue tirando', objetivo: 'Recorrido completo: baja con control', perdida: 'Recupera el brazo y extiéndelo' },
  };
}

export const DEFINICION_REMO_BARRA = crearDefinicionRemo('remo-barra', PARAMETROS_REMO_BARRA);
// Remo con mancuerna a una mano: mismo análisis, lado = brazo que trabaja.
export const DEFINICION_REMO_MANCUERNA = crearDefinicionRemo('remo-mancuerna', PARAMETROS_REMO_MANCUERNA);
