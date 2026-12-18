// PRESENTACIÓN DE CADA EJERCICIO EN LA INTERFAZ: un único mapa con la descripción corta de la tarjeta, la
// colocación de la cámara y la figura del pictograma. Es solo presentación: no se usa en el análisis.
//
// - descripcion: los mismos textos que antes estaban repartidos entre App.tsx y tipos.ts (sin cambios).
// - camara: 'lateral' o 'frontal', copiado del texto de preparación que ya existe para cada ejercicio
//   (CameraPreview.tsx para curl, sentadilla y press; adaptadoresEjercicios.ts para el resto).
// - figura: figura de palitos en la postura clave (viewBox 48×48). La dibuja Pictograma.tsx.
import type { EjercicioId, GrupoEjercicioId } from '../ejercicios/tipos';

// Punto del pictograma en coordenadas del viewBox (0-48).
export type PuntoFigura = [number, number];

// Figura de palitos: cabeza (círculo), trazos del cuerpo, articulaciones (puntos) y material (barra, banco...).
export interface Figura {
  cabeza?: PuntoFigura;
  cuerpo: PuntoFigura[][];
  articulaciones?: PuntoFigura[];
  material?: PuntoFigura[][];
  discos?: (PuntoFigura | [number, number, number])[]; // discos o mancuernas (círculo sin relleno; radio opcional)
}

export interface PresentacionEjercicio {
  descripcion: string;
  camara: 'lateral' | 'frontal';
  figura: Figura;
}

// Suelo común a varias figuras.
const SUELO: PuntoFigura[] = [[4, 44], [44, 44]];

export const PRESENTACION_EJERCICIOS: Record<EjercicioId, PresentacionEjercicio> = {
  // ---------- Ejercicios originales ----------
  // Curl: de lado, codo pegado y antebrazo subido. Texto de preparación: "Colócate de lado a la cámara."
  curl: {
    descripcion: 'Control del brazo y del codo', camara: 'lateral',
    figura: {
      cabeza: [21, 7],
      cuerpo: [[[21, 12], [21, 28]], [[21, 28], [20, 36], [20, 44]], [[21, 28], [24, 36], [25, 44]],
        [[21, 14], [22, 24], [30, 17]]],
      articulaciones: [[21, 14], [22, 24], [21, 28]],
      discos: [[31, 16]],
    },
  },
  // Sentadilla: de lado, abajo, con los brazos al frente. "Colócate de lado a la cámara."
  sentadilla: {
    descripcion: 'Profundidad y alineación', camara: 'lateral',
    figura: {
      cabeza: [26, 11],
      cuerpo: [[[24, 16], [16, 28], [28, 30], [24, 42], [30, 42]], [[24, 17], [36, 20]]],
      articulaciones: [[24, 16], [16, 28], [28, 30], [24, 42]],
      material: [SUELO],
    },
  },
  // Press de hombro: de frente, brazos arriba con la barra. "Colócate de frente a la cámara."
  'press-hombro': {
    descripcion: 'Simetría y recorrido', camara: 'frontal',
    figura: {
      cabeza: [24, 12],
      cuerpo: [[[24, 17], [24, 31]], [[17, 18], [31, 18]], [[17, 18], [13, 11], [14, 5]], [[31, 18], [35, 11], [34, 5]],
        [[24, 31], [19, 44]], [[24, 31], [29, 44]]],
      articulaciones: [[17, 18], [31, 18], [13, 11], [35, 11]],
      material: [[[8, 5], [40, 5]]],
    },
  },

  // ---------- Empuje ----------
  // Flexiones: plancha abajo, de lado.
  flexiones: {
    descripcion: 'Bajada y alineación de la cadera', camara: 'lateral',
    figura: {
      cabeza: [38, 27],
      cuerpo: [[[33, 30], [19, 33], [6, 38]], [[33, 30], [27, 34], [32, 40]]],
      articulaciones: [[33, 30], [27, 34], [19, 33]],
      material: [[[4, 41], [44, 41]]],
    },
  },
  // Elevaciones laterales: de frente, brazos en cruz a la altura de los hombros.
  'elevaciones-laterales': {
    descripcion: 'Altura y simetría de los brazos', camara: 'frontal',
    figura: {
      cabeza: [24, 8],
      cuerpo: [[[24, 13], [24, 29]], [[8, 15], [40, 15]], [[24, 29], [20, 44]], [[24, 29], [28, 44]]],
      articulaciones: [[19, 15], [29, 15]],
      discos: [[6, 15], [42, 15]],
    },
  },
  // Extensión de tríceps: de lado, codo arriba y antebrazo detrás de la cabeza.
  'extension-triceps': {
    descripcion: 'Codo estable sobre la cabeza', camara: 'lateral',
    figura: {
      cabeza: [25, 10],
      cuerpo: [[[22, 15], [22, 30]], [[22, 30], [21, 44]], [[22, 30], [25, 44]], [[22, 16], [20, 4], [13, 9]]],
      articulaciones: [[22, 16], [20, 4], [22, 30]],
      discos: [[11, 10]],
    },
  },
  // Elevaciones frontales: de lado, brazo al frente a la altura del hombro.
  'elevaciones-frontales': {
    descripcion: 'Altura del brazo y tronco quieto', camara: 'lateral',
    figura: {
      cabeza: [20, 8],
      cuerpo: [[[20, 13], [20, 29]], [[20, 29], [19, 44]], [[20, 29], [23, 44]], [[20, 15], [36, 15]]],
      articulaciones: [[20, 15], [20, 29]],
      discos: [[38, 15]],
    },
  },
  // Patada de tríceps: tronco inclinado, brazo pegado y antebrazo estirado hacia atrás.
  'patada-triceps': {
    descripcion: 'Extensión del codo con el brazo fijo', camara: 'lateral',
    figura: {
      cabeza: [37, 16],
      cuerpo: [[[32, 19], [16, 27]], [[16, 27], [21, 35], [18, 44]], [[16, 27], [13, 44]], [[31, 20], [22, 25], [10, 25]]],
      articulaciones: [[31, 20], [22, 25], [16, 27], [21, 35]],
      discos: [[8, 25]],
    },
  },
  // Fondos en paralelas: abajo, codos atrás, piernas flexionadas.
  fondos: {
    descripcion: 'Bajada y tronco', camara: 'lateral',
    figura: {
      cabeza: [27, 12],
      cuerpo: [[[25, 17], [23, 32]], [[25, 18], [17, 22], [25, 27]], [[23, 32], [26, 39], [20, 43]]],
      articulaciones: [[25, 18], [17, 22], [23, 32], [26, 39]],
      material: [[[12, 27], [36, 27]]],
    },
  },
  // Flexiones en pica: "V" invertida con la cadera alta.
  'flexiones-pica': {
    descripcion: 'Bajada con la cadera alta', camara: 'lateral',
    figura: {
      cabeza: [17, 35],
      cuerpo: [[[15, 30], [27, 13], [40, 40]], [[15, 30], [9, 33], [10, 40]]],
      articulaciones: [[15, 30], [27, 13], [9, 33]],
      material: [[[4, 41], [44, 41]]],
    },
  },

  // ---------- Tirón ----------
  // Remo con barra: tronco inclinado, codo atrás y barra en el abdomen.
  'remo-barra': {
    descripcion: 'Recorrido y tronco estable', camara: 'lateral',
    figura: {
      cabeza: [38, 15],
      cuerpo: [[[33, 18], [14, 23]], [[14, 23], [19, 33], [16, 44]], [[32, 19], [24, 17], [27, 27]]],
      articulaciones: [[32, 19], [24, 17], [14, 23], [19, 33]],
      discos: [[27, 30]],
    },
  },
  // Remo con mancuerna: una mano en el banco, codo atrás.
  'remo-mancuerna': {
    descripcion: 'Remo a una mano, tronco estable', camara: 'lateral',
    figura: {
      cabeza: [37, 17],
      cuerpo: [[[32, 20], [14, 22]], [[14, 22], [15, 44]], [[32, 21], [35, 31]], [[31, 21], [23, 15], [25, 23]]],
      articulaciones: [[32, 20], [23, 15], [14, 22]],
      material: [[[28, 32], [44, 32]], [[41, 32], [41, 44]]],
      discos: [[25, 26]],
    },
  },
  // Dominadas: de frente, colgado con la barbilla sobre la barra.
  dominadas: {
    descripcion: 'Codos de frente; barbilla y simetría', camara: 'frontal',
    figura: {
      cabeza: [24, 6],
      cuerpo: [[[14, 10], [12, 20], [19, 16]], [[34, 10], [36, 20], [29, 16]], [[19, 16], [29, 16]], [[24, 16], [24, 31]],
        [[24, 31], [21, 44]], [[24, 31], [27, 44]]],
      articulaciones: [[12, 20], [36, 20], [19, 16], [29, 16]],
      material: [[[6, 10], [42, 10]]],
    },
  },
  // Remo invertido: cuerpo recto en diagonal bajo la barra, pecho a la barra.
  'remo-invertido': {
    descripcion: 'Codo de lado; cuerpo recto', camara: 'lateral',
    figura: {
      cabeza: [36, 20],
      cuerpo: [[[31, 23], [18, 33], [6, 42]], [[31, 23], [24, 18], [31, 13]]],
      articulaciones: [[31, 23], [24, 18], [18, 33]],
      material: [SUELO],
      discos: [[32, 12]],
    },
  },
  // Jalón al pecho: de frente, sentado, barra a la altura del pecho.
  'jalon-pecho': {
    descripcion: 'Codos de frente; simetría', camara: 'frontal',
    figura: {
      cabeza: [24, 9],
      cuerpo: [[[18, 15], [30, 15]], [[24, 15], [24, 32]], [[18, 15], [12, 28], [14, 21]], [[30, 15], [36, 28], [34, 21]],
        [[24, 32], [17, 35], [17, 44]], [[24, 32], [31, 35], [31, 44]]],
      articulaciones: [[18, 15], [30, 15], [12, 28], [36, 28]],
      material: [[[8, 21], [40, 21]]],
    },
  },

  // ---------- Piernas ----------
  // Zancada: de lado, rodilla delantera a 90º y la de atrás cerca del suelo.
  zancada: {
    descripcion: 'Profundidad y tronco vertical', camara: 'lateral',
    figura: {
      cabeza: [24, 7],
      cuerpo: [[[24, 12], [24, 26]], [[24, 26], [33, 32], [33, 43]], [[24, 26], [16, 39], [9, 43]]],
      articulaciones: [[24, 26], [33, 32], [16, 39]],
      material: [SUELO],
    },
  },
  // Sentadilla frontal: de frente, abajo, con las rodillas hacia fuera.
  'sentadilla-frontal': {
    descripcion: 'Rodillas alineadas (valgo)', camara: 'frontal',
    figura: {
      cabeza: [24, 10],
      cuerpo: [[[24, 15], [24, 27]], [[18, 16], [24, 21], [30, 16]], [[19, 27], [29, 27]],
        [[19, 27], [12, 33], [15, 43]], [[29, 27], [36, 33], [33, 43]]],
      articulaciones: [[19, 27], [29, 27], [12, 33], [36, 33]],
      material: [SUELO],
    },
  },
  // Sentadilla búlgara: pie trasero en el banco, rodilla delantera flexionada.
  'sentadilla-bulgara': {
    descripcion: 'Rodilla de lado; tronco', camara: 'lateral',
    figura: {
      cabeza: [24, 7],
      cuerpo: [[[23, 12], [22, 26]], [[22, 26], [31, 32], [31, 43]], [[22, 26], [17, 38], [9, 30]]],
      articulaciones: [[22, 26], [31, 32], [17, 38]],
      material: [[[3, 30], [14, 30]], [[5, 30], [5, 44]], [[20, 44], [44, 44]]],
    },
  },
  // Peso muerto rumano: bisagra de cadera con las rodillas casi estiradas.
  'peso-muerto-rumano': {
    descripcion: 'Cadera de lado; rodillas y barra', camara: 'lateral',
    figura: {
      cabeza: [36, 12],
      cuerpo: [[[31, 15], [14, 22]], [[14, 22], [17, 33], [15, 43]], [[30, 16], [27, 30]]],
      articulaciones: [[30, 16], [14, 22], [17, 33]],
      material: [SUELO],
      discos: [[27, 33]],
    },
  },
  // Hip thrust: espalda en el banco, cadera arriba y rodilla a 90º.
  'hip-thrust': {
    descripcion: 'Cadera de lado; colocación de pies', camara: 'lateral',
    figura: {
      cabeza: [6, 16],
      cuerpo: [[[10, 20], [25, 20], [35, 20], [35, 43]]],
      articulaciones: [[10, 20], [25, 20], [35, 20]],
      material: [[[3, 24], [14, 24]], [[8, 24], [8, 44]], [[20, 44], [44, 44]]],
      discos: [[25, 17]],
    },
  },
  // Step-up: un pie en el cajón, subiendo.
  'step-up': {
    descripcion: 'Rodilla de lado; tronco', camara: 'lateral',
    figura: {
      cabeza: [21, 5],
      cuerpo: [[[20, 10], [19, 22]], [[19, 22], [27, 25], [28, 31]], [[19, 22], [16, 33], [13, 44]]],
      articulaciones: [[19, 22], [27, 25], [16, 33]],
      material: [[[22, 44], [22, 32], [42, 32], [42, 44]], [[4, 44], [44, 44]]],
    },
  },
  // Elevación de talones: de puntillas, piernas estiradas.
  'elevacion-talones': {
    descripcion: 'Talón de lado; piernas estiradas', camara: 'lateral',
    figura: {
      cabeza: [24, 6],
      cuerpo: [[[24, 11], [24, 27]], [[24, 27], [24, 37], [23, 40], [29, 44]]],
      articulaciones: [[24, 27], [24, 37], [23, 40]],
      material: [[[12, 44], [38, 44]]],
    },
  },
};

// ICONOS DE INTERFAZ con el mismo estilo de trazo (grupos, lados, cámara y vídeo).
export type IconoInterfaz = GrupoEjercicioId | 'izquierdo' | 'derecho' | 'camara' | 'video';

export const ICONOS_INTERFAZ: Record<IconoInterfaz, Figura> = {
  // Empuje: brazo que empuja una barra lejos del cuerpo.
  empuje: {
    cabeza: [10, 10],
    cuerpo: [[[10, 15], [10, 32]], [[10, 18], [24, 20], [36, 20]], [[10, 32], [8, 44]], [[10, 32], [14, 44]]],
    articulaciones: [[10, 18], [24, 20]],
    material: [[[38, 10], [38, 30]], [[28, 34], [36, 34]], [[33, 31], [36, 34], [33, 37]]],
  },
  // Tirón: brazo que trae la barra hacia el cuerpo.
  tiron: {
    cabeza: [10, 10],
    cuerpo: [[[10, 15], [10, 32]], [[10, 18], [20, 25], [24, 18]], [[10, 32], [8, 44]], [[10, 32], [14, 44]]],
    articulaciones: [[10, 18], [20, 25]],
    material: [[[26, 8], [26, 28]], [[30, 34], [40, 34]], [[33, 31], [30, 34], [33, 37]]],
  },
  // Piernas: pierna con cadera, rodilla y tobillo.
  piernas: {
    cuerpo: [[[18, 6], [30, 23], [21, 40], [32, 40]]],
    articulaciones: [[18, 6], [30, 23], [21, 40]],
  },
  // Lados: figura de perfil mirando hacia ese lado.
  izquierdo: {
    cabeza: [22, 9],
    cuerpo: [[[24, 14], [24, 30]], [[24, 30], [24, 44]], [[24, 16], [16, 22]]],
    material: [[[10, 30], [4, 36], [10, 42]]],
  },
  derecho: {
    cabeza: [26, 9],
    cuerpo: [[[24, 14], [24, 30]], [[24, 30], [24, 44]], [[24, 16], [32, 22]]],
    material: [[[38, 30], [44, 36], [38, 42]]],
  },
  // Cámara: cuerpo con objetivo.
  camara: {
    cuerpo: [[[6, 16], [16, 16], [19, 11], [29, 11], [32, 16], [42, 16], [42, 38], [6, 38], [6, 16]]],
    discos: [[24, 27, 7]],
  },
  // Vídeo: pantalla con el triángulo de reproducir.
  video: {
    cuerpo: [[[6, 10], [42, 10], [42, 38], [6, 38], [6, 10]], [[20, 17], [31, 24], [20, 31], [20, 17]]],
  },
};
