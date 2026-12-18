// --------------------------------------------------
// LANDMARKS DE MEDIAPIPE
// --------------------------------------------------
//
// Este archivo centraliza los índices
// de los landmarks que utiliza Visión Fit.
//
// MediaPipe Pose devuelve 33 landmarks.
//
// Centralizar estos índices nos permite:
//
// - evitar números repetidos;
// - reducir errores;
// - cambiar fácilmente de lado;
// - utilizar el mismo análisis
//   para izquierda y derecha;
// - simplificar CameraPreview y VideoPreview.
// --------------------------------------------------


// ==================================================
// TIPO DE LADO
// ==================================================
//
// Curl y Sentadilla pueden analizarse
// utilizando el lado izquierdo
// o el lado derecho.
//
// El Press de hombro sigue siendo bilateral.
// ==================================================

export type Lado =
  "izquierdo" |
  "derecho";


// ==================================================
// CURL DE BÍCEPS
// ==================================================
//
// MediaPipe:
//
// IZQUIERDO
// 11 -> hombro
// 13 -> codo
// 15 -> muñeca
// 23 -> cadera
//
// DERECHO
// 12 -> hombro
// 14 -> codo
// 16 -> muñeca
// 24 -> cadera
// ==================================================

export const LANDMARKS_CURL = {
  izquierdo: {
    hombro: 11,
    codo: 13,
    muneca: 15,
    cadera: 23
  },

  derecho: {
    hombro: 12,
    codo: 14,
    muneca: 16,
    cadera: 24
  }
};


// ==================================================
// SENTADILLA
// ==================================================
//
// MediaPipe:
//
// IZQUIERDO
// 11 -> hombro
// 23 -> cadera
// 25 -> rodilla
// 27 -> tobillo
//
// DERECHO
// 12 -> hombro
// 24 -> cadera
// 26 -> rodilla
// 28 -> tobillo
// ==================================================

export const LANDMARKS_SENTADILLA = {
  izquierdo: {
    hombro: 11,
    cadera: 23,
    rodilla: 25,
    tobillo: 27,
    // Talón (29/30) y punta del pie (31/32): se usan para detectar si se levanta el talón.
    talon: 29,
    puntaPie: 31
  },

  derecho: {
    hombro: 12,
    cadera: 24,
    rodilla: 26,
    tobillo: 28,
    talon: 30,
    puntaPie: 32
  }
};


// ==================================================
// PRESS DE HOMBRO
// ==================================================
//
// El Press continúa analizándose
// de forma bilateral.
//
// Por eso necesitamos simultáneamente
// los landmarks de ambos brazos.
// ==================================================

export const LANDMARKS_PRESS_HOMBRO = {
  izquierdo: {
    hombro: 11,
    codo: 13,
    muneca: 15
  },

  derecho: {
    hombro: 12,
    codo: 14,
    muneca: 16
  }
};

// ==================================================
// FLEXIONES (vista lateral)
// ==================================================
//
// Se analiza el lado que mira a la cámara:
// hombro, codo y muñeca para el ángulo del codo,
// cadera y tobillo para la alineación del cuerpo.
//
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera, 27 tobillo
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera, 28 tobillo
// ==================================================

export const LANDMARKS_FLEXIONES = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23, tobillo: 27 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24, tobillo: 28 }
};


// ==================================================
// ZANCADA (vista lateral)
// ==================================================
//
// El lado elegido es el de la pierna DELANTERA,
// que debe quedar hacia la cámara.
// El hombro solo se usa para la inclinación del tronco.
//
// IZQUIERDO: 11 hombro, 23 cadera, 25 rodilla, 27 tobillo
// DERECHO:   12 hombro, 24 cadera, 26 rodilla, 28 tobillo
// ==================================================

export const LANDMARKS_ZANCADA = {
  izquierdo: { hombro: 11, cadera: 23, rodilla: 25, tobillo: 27 },
  derecho: { hombro: 12, cadera: 24, rodilla: 26, tobillo: 28 }
};


// ==================================================
// ELEVACIONES LATERALES (vista frontal, bilateral)
// ==================================================
//
// Como el press, se analizan los dos brazos a la vez.
// El ángulo de cada lado es cadera-hombro-codo.
// La muñeca no se usa.
// ==================================================

export const LANDMARKS_ELEVACIONES = {
  izquierdo: { hombro: 11, codo: 13, cadera: 23 },
  derecho: { hombro: 12, codo: 14, cadera: 24 }
};


// ==================================================
// SENTADILLA FRONTAL (vista frontal, bilateral)
// ==================================================
//
// Se usan caderas, rodillas y tobillos de los dos lados:
// la altura de la cadera para contar y la separación
// de rodillas y tobillos para el valgo.
// ==================================================

export const LANDMARKS_SENTADILLA_FRONTAL = {
  izquierdo: { cadera: 23, rodilla: 25, tobillo: 27 },
  derecho: { cadera: 24, rodilla: 26, tobillo: 28 }
};


// ==================================================
// EXTENSIÓN DE TRÍCEPS (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera
// ==================================================

export const LANDMARKS_EXTENSION_TRICEPS = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24 }
};


// ==================================================
// ELEVACIONES FRONTALES (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 23 cadera
// DERECHO:   12 hombro, 14 codo, 24 cadera
// ==================================================

export const LANDMARKS_ELEVACIONES_FRONTALES = {
  izquierdo: { hombro: 11, codo: 13, cadera: 23 },
  derecho: { hombro: 12, codo: 14, cadera: 24 }
};


// ==================================================
// PATADA DE TRÍCEPS (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera
// ==================================================

export const LANDMARKS_PATADA_TRICEPS = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24 }
};


// ==================================================
// FONDOS EN PARALELAS (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera
// ==================================================

export const LANDMARKS_FONDOS = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24 }
};


// ==================================================
// FLEXIONES EN PICA (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera, 27 tobillo
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera, 28 tobillo
// ==================================================

export const LANDMARKS_FLEXIONES_PICA = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23, tobillo: 27 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24, tobillo: 28 }
};


// ==================================================
// REMO INCLINADO CON BARRA (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera
// ==================================================

export const LANDMARKS_REMO = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24 }
};


// ==================================================
// REMO CON MANCUERNA A UNA MANO (vista lateral)
// ==================================================
// Usa los mismos puntos que el remo con barra (LANDMARKS_REMO);
// el lado elegido es el del brazo que trabaja.
// ==================================================


// ==================================================
// DOMINADAS (vista frontal, bilateral)
// ==================================================
// 0 nariz (opcional), 11/12 hombros, 13/14 codos, 15/16 muñecas.
// El lado no cambia nada: se usan los dos brazos.
// ==================================================

const PUNTOS_DOMINADAS = {
  nariz: 0, hombroIzquierdo: 11, hombroDerecho: 12, codoIzquierdo: 13, codoDerecho: 14,
  munecaIzquierda: 15, munecaDerecha: 16
};
export const LANDMARKS_DOMINADAS = { izquierdo: PUNTOS_DOMINADAS, derecho: PUNTOS_DOMINADAS };


// ==================================================
// REMO INVERTIDO (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 13 codo, 15 muñeca, 23 cadera, 27 tobillo (opcional)
// DERECHO:   12 hombro, 14 codo, 16 muñeca, 24 cadera, 28 tobillo (opcional)
// ==================================================

export const LANDMARKS_REMO_INVERTIDO = {
  izquierdo: { hombro: 11, codo: 13, muneca: 15, cadera: 23, tobillo: 27 },
  derecho: { hombro: 12, codo: 14, muneca: 16, cadera: 24, tobillo: 28 }
};


// ==================================================
// JALÓN AL PECHO (vista frontal, bilateral)
// ==================================================
// 11/12 hombros, 13/14 codos, 15/16 muñecas. El lado no cambia nada.
// ==================================================

const PUNTOS_JALON_PECHO = {
  hombroIzquierdo: 11, hombroDerecho: 12, codoIzquierdo: 13, codoDerecho: 14, munecaIzquierda: 15, munecaDerecha: 16
};
export const LANDMARKS_JALON_PECHO = { izquierdo: PUNTOS_JALON_PECHO, derecho: PUNTOS_JALON_PECHO };


// ==================================================
// SENTADILLA BÚLGARA (vista lateral, pierna delantera)
// ==================================================
// IZQUIERDO: 11 hombro (opcional), 23 cadera, 25 rodilla, 27 tobillo
// DERECHO:   12 hombro (opcional), 24 cadera, 26 rodilla, 28 tobillo
// ==================================================

export const LANDMARKS_SENTADILLA_BULGARA = {
  izquierdo: { hombro: 11, cadera: 23, rodilla: 25, tobillo: 27 },
  derecho: { hombro: 12, cadera: 24, rodilla: 26, tobillo: 28 }
};


// ==================================================
// PESO MUERTO RUMANO (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 15 muñeca (opcional), 23 cadera, 25 rodilla, 27 tobillo
// DERECHO:   12 hombro, 16 muñeca (opcional), 24 cadera, 26 rodilla, 28 tobillo
// ==================================================

export const LANDMARKS_PESO_MUERTO_RUMANO = {
  izquierdo: { hombro: 11, muneca: 15, cadera: 23, rodilla: 25, tobillo: 27 },
  derecho: { hombro: 12, muneca: 16, cadera: 24, rodilla: 26, tobillo: 28 }
};


// ==================================================
// HIP THRUST (vista lateral)
// ==================================================
// IZQUIERDO: 11 hombro, 23 cadera, 25 rodilla, 27 tobillo (opcional)
// DERECHO:   12 hombro, 24 cadera, 26 rodilla, 28 tobillo (opcional)
// ==================================================

export const LANDMARKS_HIP_THRUST = {
  izquierdo: { hombro: 11, cadera: 23, rodilla: 25, tobillo: 27 },
  derecho: { hombro: 12, cadera: 24, rodilla: 26, tobillo: 28 }
};


// ==================================================
// STEP-UP (vista lateral, pierna del cajón)
// ==================================================
// Mismos puntos que la sentadilla búlgara: hombro (opcional), cadera, rodilla y tobillo del lado elegido.
// ==================================================

export const LANDMARKS_STEP_UP = LANDMARKS_SENTADILLA_BULGARA;


// ==================================================
// ELEVACIÓN DE TALONES (vista lateral)
// ==================================================
// IZQUIERDO: 23 cadera (opcional), 25 rodilla, 27 tobillo, 29 talón, 31 punta del pie
// DERECHO:   24 cadera (opcional), 26 rodilla, 28 tobillo, 30 talón, 32 punta del pie
// ==================================================

export const LANDMARKS_ELEVACION_TALONES = {
  izquierdo: { cadera: 23, rodilla: 25, tobillo: 27, talon: 29, puntaPie: 31 },
  derecho: { cadera: 24, rodilla: 26, tobillo: 28, talon: 30, puntaPie: 32 }
};
