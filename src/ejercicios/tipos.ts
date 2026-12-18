// --------------------------------------------------
// EJERCICIOS DE VISIÓN FIT
// --------------------------------------------------
//
// En este archivo definimos:
//
// - los identificadores de ejercicios;
// - la información que necesita cada ejercicio;
// - qué ejercicios están disponibles.
//
// App.tsx utilizará esta lista para generar
// automáticamente los botones.
// --------------------------------------------------


// --------------------------------------------------
// IDENTIFICADORES
// --------------------------------------------------

// Identificadores internos de los ejercicios.
//
// Utilizamos valores cortos porque después
// los emplearemos para decidir qué componente
// y qué analizador debemos utilizar.
export type EjercicioId =
  "curl" |
  "sentadilla" |
  "press-hombro" |
  // Ejercicios nuevos (umbrales provisionales, a calibrar).
  "flexiones" |
  "zancada" |
  "elevaciones-laterales" |
  "sentadilla-frontal" |
  "extension-triceps" |
  "elevaciones-frontales" |
  "patada-triceps" |
  "fondos" |
  "flexiones-pica" |
  "remo-barra" |
  "remo-mancuerna" |
  "dominadas" |
  "remo-invertido" |
  "jalon-pecho" |
  "sentadilla-bulgara" |
  "peso-muerto-rumano" |
  "hip-thrust" |
  "step-up" |
  "elevacion-talones";


// --------------------------------------------------
// GRUPOS DE ENTRENAMIENTO (PUSH / PULL / LEGS)
// --------------------------------------------------

// Los ejercicios se agrupan por patrón de movimiento,
// como en una rutina Push / Pull / Legs:
//
// - empuje: se aleja el peso del cuerpo (pecho, hombros, tríceps);
// - tirón: se acerca el peso al cuerpo (espalda, bíceps);
// - piernas: tren inferior.
export type GrupoEjercicioId =
  "empuje" |
  "tiron" |
  "piernas";

export interface GrupoEjercicio {
  id: GrupoEjercicioId;

  // Nombre en español y su equivalente en inglés.
  nombre: string;
  nombreIngles: string;

  // Descripción corta que se muestra bajo el título.
  descripcion: string;
}

// Orden en el que aparecen los grupos en la pantalla de inicio.
export const GRUPOS_EJERCICIO: GrupoEjercicio[] = [
  { id: "empuje", nombre: "Empuje", nombreIngles: "Push", descripcion: "Pecho, hombros y tríceps" },
  { id: "tiron", nombre: "Tirón", nombreIngles: "Pull", descripcion: "Espalda y bíceps" },
  { id: "piernas", nombre: "Piernas", nombreIngles: "Legs", descripcion: "Cuádriceps, glúteos e isquiotibiales" }
];


// --------------------------------------------------
// INTERFAZ DE EJERCICIO
// --------------------------------------------------

// Define la información mínima
// que necesitamos de cada ejercicio.
export interface Ejercicio {
  // Identificador interno.
  id: EjercicioId;

  // Nombre que verá el usuario.
  nombre: string;

  // Grupo de entrenamiento al que pertenece
  // (empuje, tirón o piernas).
  grupo: GrupoEjercicioId;

  // Opcionales, solo para los ejercicios Push / Pull / Legs nuevos
  // (los anteriores tienen su icono y descripción en App.tsx):
  // icono de la tarjeta, descripción corta y si hay que elegir lado.
  icono?: string;
  descripcion?: string;
  usaLado?: boolean;

  // Indica si el ejercicio
  // puede utilizarse actualmente.
  disponible: boolean;
}


// --------------------------------------------------
// LISTA DE EJERCICIOS
// --------------------------------------------------

export const EJERCICIOS:
  Ejercicio[] = [

    // ------------------------------------------------
    // CURL DE BÍCEPS
    // ------------------------------------------------

    {
      id:
        "curl",

      grupo:
        "tiron",

      nombre:
        "Curl de bíceps",

      disponible:
        true
    },


    // ------------------------------------------------
    // SENTADILLA
    // ------------------------------------------------

    {
      id:
        "sentadilla",

      grupo:
        "piernas",

      nombre:
        "Sentadilla",

      disponible:
        true
    },


    // ------------------------------------------------
    // PRESS DE HOMBRO
    // ------------------------------------------------

    // Ya está disponible para comenzar
    // las pruebas con cámara.
    //
    // El análisis se realizará de frente
    // utilizando los dos brazos.
    {
      id:
        "press-hombro",

      grupo:
        "empuje",

      nombre:
        "Press de hombro",

      disponible:
        true
    },


    // ------------------------------------------------
    // FLEXIONES
    // ------------------------------------------------

    // Vista lateral, con el lado elegido mirando a la cámara.
    {
      id:
        "flexiones",

      grupo:
        "empuje",

      nombre:
        "Flexiones",

      disponible:
        true
    },


    // ------------------------------------------------
    // ZANCADA
    // ------------------------------------------------

    // Vista lateral, con la pierna delantera hacia la cámara.
    {
      id:
        "zancada",

      grupo:
        "piernas",

      nombre:
        "Zancada",

      disponible:
        true
    },


    // ------------------------------------------------
    // ELEVACIONES LATERALES
    // ------------------------------------------------

    // Vista frontal, los dos brazos a la vez.
    {
      id:
        "elevaciones-laterales",

      grupo:
        "empuje",

      nombre:
        "Elevaciones laterales",

      disponible:
        true
    },


    // ------------------------------------------------
    // SENTADILLA FRONTAL
    // ------------------------------------------------

    // Vista frontal. Ejercicio separado de la sentadilla
    // lateral para no cambiar su análisis.
    {
      id:
        "sentadilla-frontal",

      grupo:
        "piernas",

      nombre:
        "Sentadilla frontal",

      disponible:
        true
    },


    // ------------------------------------------------
    // EXTENSIÓN DE TRÍCEPS (empuje). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "extension-triceps",

      grupo:
        "empuje",

      nombre:
        "Extensión de tríceps",

      icono: "⤒",
      descripcion: "Codo estable sobre la cabeza",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // ELEVACIONES FRONTALES (empuje). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "elevaciones-frontales",

      grupo:
        "empuje",

      nombre:
        "Elevaciones frontales",

      icono: "⤴",
      descripcion: "Altura del brazo y tronco quieto",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // PATADA DE TRÍCEPS (empuje). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "patada-triceps",

      grupo:
        "empuje",

      nombre:
        "Patada de tríceps",

      icono: "↩",
      descripcion: "Extensión del codo con el brazo fijo",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // FONDOS EN PARALELAS (empuje). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "fondos",

      grupo:
        "empuje",

      nombre:
        "Fondos en paralelas",

      icono: "⥥",
      descripcion: "Bajada y tronco",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // FLEXIONES EN PICA (empuje). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "flexiones-pica",

      grupo:
        "empuje",

      nombre:
        "Flexiones en pica",

      icono: "⋀",
      descripcion: "Bajada con la cadera alta",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // REMO CON BARRA (tiron). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "remo-barra",

      grupo:
        "tiron",

      nombre:
        "Remo con barra",

      icono: "⇠",
      descripcion: "Recorrido y tronco estable",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // REMO CON MANCUERNA (tiron). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "remo-mancuerna",

      grupo:
        "tiron",

      nombre:
        "Remo con mancuerna",

      icono: "↜",
      descripcion: "Remo a una mano, tronco estable",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // DOMINADAS (tiron). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "dominadas",

      grupo:
        "tiron",

      nombre:
        "Dominadas",

      icono: "🧗",
      descripcion: "Codos de frente; barbilla y simetría",
      usaLado: false,

      disponible:
        true
    },


    // ------------------------------------------------
    // REMO INVERTIDO (tiron). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "remo-invertido",

      grupo:
        "tiron",

      nombre:
        "Remo invertido",

      icono: "🤸",
      descripcion: "Codo de lado; cuerpo recto",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // JALÓN AL PECHO (tiron). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "jalon-pecho",

      grupo:
        "tiron",

      nombre:
        "Jalón al pecho",

      icono: "⬇️",
      descripcion: "Codos de frente; simetría",
      usaLado: false,

      disponible:
        true
    },


    // ------------------------------------------------
    // SENTADILLA BÚLGARA (piernas). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "sentadilla-bulgara",

      grupo:
        "piernas",

      nombre:
        "Sentadilla búlgara",

      icono: "🪑",
      descripcion: "Rodilla de lado; tronco",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // PESO MUERTO RUMANO (piernas). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "peso-muerto-rumano",

      grupo:
        "piernas",

      nombre:
        "Peso muerto rumano",

      icono: "🏋️",
      descripcion: "Cadera de lado; rodillas y barra",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // HIP THRUST (piernas). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "hip-thrust",

      grupo:
        "piernas",

      nombre:
        "Hip thrust",

      icono: "🍑",
      descripcion: "Cadera de lado; colocación de pies",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // STEP-UP (piernas). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "step-up",

      grupo:
        "piernas",

      nombre:
        "Step-up",

      icono: "📦",
      descripcion: "Rodilla de lado; tronco",
      usaLado: true,

      disponible:
        true
    },


    // ------------------------------------------------
    // ELEVACIÓN DE TALONES (piernas). Umbrales provisionales (a calibrar).
    // ------------------------------------------------

    {
      id:
        "elevacion-talones",

      grupo:
        "piernas",

      nombre:
        "Elevación de talones",

      icono: "🦶",
      descripcion: "Talón de lado; piernas estiradas",
      usaLado: true,

      disponible:
        true
    }

  ];