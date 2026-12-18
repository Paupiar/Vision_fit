// Importamos los hooks necesarios de React.

import {

  useEffect,

  useRef,

  useState

} from "react";

// Tipo del evento utilizado

// al seleccionar un archivo.

import type {

  ChangeEvent

} from "react";

// Estilos generales.

import "./App.css";

// --------------------------------------------------

// COMPONENTES

// --------------------------------------------------

import CameraPreview

  from "./components/CameraPreview";

import VideoPreview

  from "./components/VideoPreview";

// --------------------------------------------------

// EJERCICIOS

// --------------------------------------------------

import {

  EJERCICIOS,

  GRUPOS_EJERCICIO

} from "./ejercicios/tipos";

import type {

  EjercicioId,

  GrupoEjercicioId

} from "./ejercicios/tipos";

// --------------------------------------------------

// LADO

// --------------------------------------------------

import type {

  Lado

} from "./ejercicios/landmarks";

// ==================================================

// HERRAMIENTAS TEMPORALES DE PRUEBA

// ==================================================

//

// Cuando terminemos las pruebas de rendimiento,

// cambiaremos este valor a false.

//

// El botón y el panel dejarán de mostrarse,

// pero todo el código seguirá disponible.

// ==================================================

const MOSTRAR_BOTON_METRICAS_RENDIMIENTO =

  false;

// Icono decorativo de cada grupo de ejercicios.
const ICONO_GRUPO: Record<GrupoEjercicioId, string> = { empuje: "💪", tiron: "🧗", piernas: "🦵" };

// Icono y descripción corta de cada ejercicio para las tarjetas de la pantalla de inicio.
function obtenerIconoEjercicio(

  ejercicio: EjercicioId

) {

  // Los ejercicios Push / Pull / Legs nuevos traen su icono en tipos.ts.
  const definido = EJERCICIOS.find(function (e) { return e.id === ejercicio; })?.icono;

  if (definido) {

    return definido;

  }

  if (ejercicio === "curl") {

    return "↗";

  }

  if (ejercicio === "sentadilla") {

    return "↓";

  }

  // Ejercicios nuevos.

  if (ejercicio === "flexiones") {

    return "⇣";

  }

  if (ejercicio === "zancada") {

    return "⤓";

  }

  if (ejercicio === "elevaciones-laterales") {

    return "⟷";

  }

  if (ejercicio === "sentadilla-frontal") {

    return "⇊";

  }

  return "↑";

}

function obtenerDescripcionEjercicio(

  ejercicio: EjercicioId

) {

  // Los ejercicios Push / Pull / Legs nuevos traen su descripción en tipos.ts.
  const definida = EJERCICIOS.find(function (e) { return e.id === ejercicio; })?.descripcion;

  if (definida) {

    return definida;

  }

  if (ejercicio === "curl") {

    return "Control del brazo y del codo";

  }

  if (ejercicio === "sentadilla") {

    return "Profundidad y alineación";

  }

  // Ejercicios nuevos (umbrales provisionales, a calibrar).

  if (ejercicio === "flexiones") {

    return "Bajada y alineación de la cadera";

  }

  if (ejercicio === "zancada") {

    return "Profundidad y tronco vertical";

  }

  if (ejercicio === "elevaciones-laterales") {

    return "Altura y simetría de los brazos";

  }

  if (ejercicio === "sentadilla-frontal") {

    return "Rodillas alineadas (valgo)";

  }

  return "Simetría y recorrido";

}

// PANTALLA PRINCIPAL. Guarda lo que elige el usuario (ejercicio, lado y fuente: cámara o vídeo)
// y monta CameraPreview o VideoPreview con esas opciones. No analiza nada: solo coordina.
function App() {

  // ==================================================

  // EJERCICIO

  // ==================================================

  const [

    ejercicioSeleccionado,

    setEjercicioSeleccionado

  ] =

    useState<EjercicioId | null>(

      null

    );

  // ==================================================
  // GRUPO ABIERTO (EMPUJE / TIRÓN / PIERNAS)
  // ==================================================
  // Primero se elige el grupo y después aparecen sus ejercicios. null = ningún grupo abierto.
  const [grupoAbierto, setGrupoAbierto] = useState<GrupoEjercicioId | null>(null);
  const grupoActivo = GRUPOS_EJERCICIO.find(function (g) { return g.id === grupoAbierto; }) ?? null;

  // ==================================================

  // LADO

  // ==================================================

  const [

    ladoSeleccionado,

    setLadoSeleccionado

  ] =

    useState<Lado>(

      "derecho"

    );

  // ==================================================

  // CÁMARA

  // ==================================================

  const [

    mostrarCamara,

    setMostrarCamara

  ] =

    useState<boolean>(

      false

    );

  // ==================================================

  // REINICIO DEL ANÁLISIS

  // ==================================================

  //

  // Cada vez que este número cambia,

  // los componentes reciben la orden

  // de comenzar una sesión nueva.

  // ==================================================

  const [

    reinicioAnalisis,

    setReinicioAnalisis

  ] =

    useState<number>(

      0

    );

  // ==================================================

  // MÉTRICAS DE RENDIMIENTO

  // ==================================================

  // El panel está oculto al abrir la aplicación.

  // El usuario puede mostrarlo desde el botón

  // situado junto a Reiniciar análisis.

  const [

    mostrarMetricasRendimiento,

    setMostrarMetricasRendimiento

  ] =

    useState<boolean>(

      false

    );

  // ==================================================

  // VÍDEO

  // ==================================================

  const inputVideoRef =

    useRef<HTMLInputElement | null>(

      null

    );

  // URL temporal (blob) del vídeo elegido: el archivo no se sube a ningún sitio, se lee en el navegador.
  const urlVideoRef =

    useRef<string | null>(

      null

    );

  const [

    nombreVideo,

    setNombreVideo

  ] =

    useState<string>(

      ""

    );

  const [

    urlVideo,

    setUrlVideo

  ] =

    useState<string | null>(

      null

    );

  // ==================================================

  // SELECTOR DE LADO

  // ==================================================

  const mostrarSelectorLado =

    ejercicioSeleccionado ===

      "curl" ||

    ejercicioSeleccionado ===

      "sentadilla" ||

    // Ejercicios nuevos de vista lateral: se sigue el lado que mira a la cámara.
    ejercicioSeleccionado ===

      "flexiones" ||

    // Zancada: el lado es el de la pierna delantera.
    ejercicioSeleccionado ===

      "zancada" ||

    // Ejercicios Push / Pull / Legs nuevos: lo indica usaLado en tipos.ts.
    EJERCICIOS.some(function (e) {

      return e.id === ejercicioSeleccionado && e.usaLado === true;

    });

  // ==================================================

  // ¿HAY UN ANÁLISIS ACTIVO?

  // ==================================================

  //

  // Mostramos el botón de reinicio

  // si existe cámara activa

  // o un vídeo seleccionado.

  // ==================================================

  const hayAnalisis =

    mostrarCamara ||

    urlVideo !==

      null;

// Las métricas ya están conectadas

  // a los vídeos de los tres ejercicios.

  const ejercicioConMetricas =

    ejercicioSeleccionado ===

      "curl" ||

    ejercicioSeleccionado ===

      "sentadilla" ||

    ejercicioSeleccionado ===

      "press-hombro";

  // El botón solo aparece cuando:

  //

  // - la herramienta temporal está activada;

  // - el ejercicio tiene métricas;

  // - existe un vídeo cargado;

  // - la cámara no está activa.

  const mostrarBotonMetricas =

    MOSTRAR_BOTON_METRICAS_RENDIMIENTO &&

    ejercicioConMetricas &&

    urlVideo !==

      null &&

    !mostrarCamara;

  // ==================================================

  // LIMPIAR VÍDEO

  // ==================================================

  function limpiarVideoSeleccionado() {

    // Liberamos la URL temporal

    // del vídeo anterior.

    if (

      urlVideoRef.current !==

      null

    ) {

      URL.revokeObjectURL(

        urlVideoRef.current

      );

      urlVideoRef.current =

        null;

    }

    setUrlVideo(

      null

    );

    setNombreVideo(

      ""

    );

    // Cada vídeo nuevo comienza con

    // el panel de pruebas oculto.

    setMostrarMetricasRendimiento(

      false

    );

    // Reiniciamos el input

    // para permitir seleccionar

    // posteriormente el mismo archivo.

    if (

      inputVideoRef.current

    ) {

      inputVideoRef.current.value =

        "";

    }

  }

  // ==================================================

  // SELECCIONAR EJERCICIO

  // ==================================================

  function seleccionarEjercicio(

    ejercicio: EjercicioId

  ) {

    const ejercicioEncontrado =

      EJERCICIOS.find(

        function (elemento) {

          return (

            elemento.id ===

            ejercicio

          );

        }

      );

    // Evitamos seleccionar

    // ejercicios no disponibles.

    if (

      !ejercicioEncontrado ||

      !ejercicioEncontrado.disponible

    ) {

      return;

    }

    // Apagamos cualquier cámara activa.

    setMostrarCamara(

      false

    );

    // Si realmente cambiamos

    // de ejercicio,

    // eliminamos el vídeo anterior.

    if (

      ejercicioSeleccionado !==

      ejercicio

    ) {

      limpiarVideoSeleccionado();

    }

    setEjercicioSeleccionado(

      ejercicio

    );

    // Consideramos la selección

    // de ejercicio como una nueva sesión.

    setReinicioAnalisis(

      function (

        valorAnterior

      ) {

        return (

          valorAnterior +

          1

        );

      }

    );

    console.log(

      "Ejercicio seleccionado:",

      ejercicio

    );

  }

  // ==================================================

  // SELECCIONAR LADO

  // ==================================================

  function seleccionarLado(

    lado: Lado

  ) {

    if (

      ladoSeleccionado ===

      lado

    ) {

      return;

    }

    setLadoSeleccionado(

      lado

    );

    // Cambiar de lado implica

    // iniciar una sesión nueva.

    setReinicioAnalisis(

      function (

        valorAnterior

      ) {

        return (

          valorAnterior +

          1

        );

      }

    );

    console.log(

      "Lado seleccionado:",

      lado

    );

  }

  // ==================================================

  // REINICIAR ANÁLISIS

  // ==================================================

  function reiniciarAnalisisActual() {

    // Solo cambiamos este contador.

    //

    // En cámara:

    // se reinicia la lógica

    // sin destruir el componente.

    //

    // En vídeo:

    // la key cambia y React

    // crea una sesión nueva.

    setReinicioAnalisis(

      function (

        valorAnterior

      ) {

        return (

          valorAnterior +

          1

        );

      }

    );

    console.log(

      "Análisis reiniciado"

    );

  }

  // ==================================================

  // MOSTRAR / OCULTAR MÉTRICAS

  // ==================================================

  function alternarMetricasRendimiento() {

    setMostrarMetricasRendimiento(

      function (

        valorAnterior

      ) {

        return (

          !valorAnterior

        );

      }

    );

  }

  // ==================================================

  // ENCENDER / APAGAR CÁMARA

  // ==================================================

  function cambiarCamara() {

    setMostrarCamara(

      function (

        valorAnterior

      ) {

        return (

          !valorAnterior

        );

      }

    );

  }

  // ==================================================

  // ABRIR SELECTOR DE VÍDEO

  // ==================================================

  function abrirSelectorVideo() {

    if (

      ejercicioSeleccionado ===

      null

    ) {

      return;

    }

    if (

      inputVideoRef.current

    ) {

      // Permitimos seleccionar

      // de nuevo el mismo archivo.

      inputVideoRef.current.value =

        "";

      inputVideoRef.current.click();

    }

  }

  // ==================================================

  // SELECCIONAR VÍDEO

  // ==================================================

  function seleccionarVideo(

    evento:

      ChangeEvent<HTMLInputElement>

  ) {

    const archivo =

      evento.target.files?.[0];

    // Si el usuario cancela,

    // no hacemos nada.

    if (

      !archivo

    ) {

      return;

    }

    // Comprobamos que sea

    // realmente un vídeo.

    if (

      !archivo.type.startsWith(

        "video/"

      )

    ) {

      console.error(

        "El archivo seleccionado no es un vídeo"

      );

      return;

    }

    // Liberamos una URL anterior.

    if (

      urlVideoRef.current !==

      null

    ) {

      URL.revokeObjectURL(

        urlVideoRef.current

      );

    }

    // Creamos una URL local

    // para reproducir el archivo.

    const nuevaUrl =

      URL.createObjectURL(

        archivo

      );

    urlVideoRef.current =

      nuevaUrl;

    setUrlVideo(

      nuevaUrl

    );

    setNombreVideo(

      archivo.name

    );

    // Un vídeo recién seleccionado empieza

    // con las métricas ocultas.

    setMostrarMetricasRendimiento(

      false

    );

    // Cuando seleccionamos vídeo,

    // apagamos la cámara.

    setMostrarCamara(

      false

    );

    // El vídeo nuevo comienza

    // una sesión nueva.

    setReinicioAnalisis(

      function (

        valorAnterior

      ) {

        return (

          valorAnterior +

          1

        );

      }

    );

    console.log(

      "Vídeo seleccionado:",

      archivo.name

    );

  }

  // ==================================================

  // LIMPIEZA DE LA APLICACIÓN

  // ==================================================

  useEffect(function () {

    return function limpiarAplicacion() {

      if (

        urlVideoRef.current !==

        null

      ) {

        URL.revokeObjectURL(

          urlVideoRef.current

        );

        urlVideoRef.current =

          null;

      }

    };

  }, []);

  // ==================================================

  // INTERFAZ

  // ==================================================

  return (

    <main>

      <div className="vision-fit-page">

        <div className="vision-fit-content">

      {/* ==============================================

          CABECERA

          ============================================== */}

      <div className="vision-fit-header">

        <div className="vision-fit-hero-copy">

          <p className="vision-fit-kicker">

            ANÁLISIS DE MOVIMIENTO

          </p>

          <h1>

            VISIÓN FIT

          </h1>

          <p className="vision-fit-hero-description">

            Selecciona un ejercicio y recibe feedback visual sobre tu movimiento

            mientras entrenas.

          </p>

        </div>

        {/* ============================================

            SELECTOR DE EJERCICIO

            ============================================ */}

        <section className="exercise-selector exercise-selector-main">

          <div className="selector-heading">

            <div>

              <h2>

                Elige el ejercicio

              </h2>

              <p>

                Selecciona qué movimiento quieres analizar.

              </p>

            </div>

            <span className="selector-state">

              {ejercicioSeleccionado === null ? "Pendiente" : "Seleccionado"}

            </span>

          </div>

          {/* PASO 1: elegir el grupo (empuje, tirón o piernas). Cada botón despliega sus ejercicios debajo;
              aria-expanded indica a los lectores de pantalla si el grupo está abierto. */}
          <div className="exercise-buttons exercise-group-buttons">

            {GRUPOS_EJERCICIO.map(function (grupo) {

              const abierto = grupo.id === grupoAbierto;
              const cantidad = EJERCICIOS.filter(function (e) { return e.grupo === grupo.id; }).length;

              return (

                <button
                  key={grupo.id}
                  type="button"
                  aria-expanded={abierto}
                  aria-controls={"ejercicios-" + grupo.id}
                  onClick={function () {
                    // Al pulsar el grupo abierto se cierra; si no, se abre ese.
                    setGrupoAbierto(abierto ? null : grupo.id);
                  }}
                  className={"exercise-button exercise-group-button" + (abierto ? " exercise-button-active" : "")}
                >

                  <span className="exercise-button-icon" aria-hidden="true">
                    {ICONO_GRUPO[grupo.id]}
                  </span>

                  <span className="exercise-button-copy">
                    <strong>
                      {grupo.nombre}{" "}
                      <span className="exercise-group-english">{grupo.nombreIngles}</span>
                    </strong>
                    <small>{cantidad} ejercicios · {grupo.descripcion}</small>
                  </span>

                  <span className="exercise-button-arrow" aria-hidden="true">
                    {abierto ? "▲" : "▼"}
                  </span>

                </button>

              );

            })}

          </div>

          {/* PASO 2: ejercicios del grupo abierto. Hasta elegir un grupo se muestra una indicación. */}
          {grupoActivo === null ? (

            <p className="exercise-group-hint">
              Elige empuje, tirón o piernas para ver sus ejercicios.
            </p>

          ) : (

            <div
              id={"ejercicios-" + grupoActivo.id}
              className="exercise-group"
              role="group"
              aria-labelledby={"grupo-" + grupoActivo.id}
            >

              <div className="exercise-group-heading">
                <h3 id={"grupo-" + grupoActivo.id}>
                  {grupoActivo.nombre}{" "}
                  <span className="exercise-group-english">{grupoActivo.nombreIngles}</span>
                </h3>
                <p>{grupoActivo.descripcion}</p>
              </div>

          <div className="exercise-buttons">

            {EJERCICIOS.filter(function (ejercicio) {

              return ejercicio.grupo === grupoActivo.id;

            }).map(

              function (ejercicio) {

                const seleccionado =

                  ejercicio.id ===

                  ejercicioSeleccionado;

                return (

                  <button

                    key={

                      ejercicio.id

                    }

                    type="button"

                    // Accesibilidad: el lector de pantalla anuncia qué ejercicio está seleccionado.
                    aria-pressed={

                      seleccionado

                    }

                    disabled={

                      !ejercicio.disponible

                    }

                    onClick={

                      function () {

                        seleccionarEjercicio(

                          ejercicio.id

                        );

                      }

                    }

                    className={

                      "exercise-button exercise-" +

                      ejercicio.id +

                      (seleccionado

                        ? " exercise-button-active"

                        : "")

                    }

                  >

                    <span className="exercise-button-icon" aria-hidden="true">

                      {obtenerIconoEjercicio(ejercicio.id)}

                    </span>

                    <span className="exercise-button-copy">

                      <strong>

                        {ejercicio.nombre}

                      </strong>

                      <small>

                        {ejercicio.disponible

                          ? obtenerDescripcionEjercicio(ejercicio.id)

                          : "Disponible próximamente"}

                      </small>

                    </span>

                    <span className="exercise-button-arrow" aria-hidden="true">

                      →

                    </span>

                    {!ejercicio.disponible ? (

                      <span className="exercise-button-badge">

                        Próximamente

                      </span>

                    ) : null}

                  </button>

                );

              }

            )}

          </div>

            </div>

          )}

        </section>

        {/* ============================================

            SELECTOR DE LADO

            ============================================ */}

        {mostrarSelectorLado ? (

          <section className="exercise-selector side-selector">

            <div className="selector-heading selector-heading-compact">

              <div>

                <h2>

                  Elige el lado

                </h2>

                <p>

                  Indica qué lado debe seguir la cámara.

                </p>

              </div>

              <span className="selector-state">

                {ladoSeleccionado === "derecho" ? "Derecho" : "Izquierdo"}

              </span>

            </div>

            <div className="exercise-buttons side-buttons">

              <button

                type="button"

                // Accesibilidad: anuncia qué lado está seleccionado.

                aria-pressed={

                  ladoSeleccionado === "izquierdo"

                }

                onClick={

                  function () {

                    seleccionarLado(

                      "izquierdo"

                    );

                  }

                }

                className={

                  ladoSeleccionado === "izquierdo"

                    ? "exercise-button side-button exercise-button-active"

                    : "exercise-button side-button"

                }

              >

                <span className="side-button-icon" aria-hidden="true">←</span>

                Izquierdo

              </button>

              <button

                type="button"

                // Accesibilidad: anuncia qué lado está seleccionado.

                aria-pressed={

                  ladoSeleccionado === "derecho"

                }

                onClick={

                  function () {

                    seleccionarLado(

                      "derecho"

                    );

                  }

                }

                className={

                  ladoSeleccionado === "derecho"

                    ? "exercise-button side-button exercise-button-active"

                    : "exercise-button side-button"

                }

              >

                <span className="side-button-icon" aria-hidden="true">→</span>

                Derecho

              </button>

            </div>

          </section>

        ) : null}

        {/* ============================================

            FUENTE DE ANÁLISIS

            ============================================ */}

        {ejercicioSeleccionado !==

        null ? (

          <section className="analysis-source-selector">

            <div className="selector-heading selector-heading-compact">

              <div>

                <h2>

                  Configura el análisis

                </h2>

                <p>

                  Elige una fuente para empezar la sesión.

                </p>

              </div>

              <span className="selector-state">

                {hayAnalisis ? "Sesión activa" : "Listo para empezar"}

              </span>

            </div>

            <div className="analysis-source-buttons">

              {/* ======================================

                  CÁMARA

                  ====================================== */}

              <button

                type="button"

                className={

                  mostrarCamara

                    ? "source-button source-button-active"

                    : "source-button"

                }

                onClick={

                  cambiarCamara

                }

              >

                <span className="source-button-icon" aria-hidden="true">◉</span>

                <span className="source-button-copy">

                  <strong>{mostrarCamara ? "Cámara activa" : "Usar cámara"}</strong>

                  <small>Analiza el movimiento en directo</small>

                </span>

                <span className="source-button-arrow" aria-hidden="true">→</span>

              </button>

              {/* ======================================

                  VÍDEO

                  ====================================== */}

              <button

                type="button"

                className={

                  urlVideo !== null

                    ? "source-button source-button-active"

                    : "source-button"

                }

                onClick={

                  abrirSelectorVideo

                }

              >

                <span className="source-button-icon" aria-hidden="true">▶</span>

                <span className="source-button-copy">

                  <strong>Subir un vídeo</strong>

                  <small>Analiza una grabación guardada</small>

                </span>

                <span className="source-button-arrow" aria-hidden="true">→</span>

              </button>

              {/* ======================================

                  REINICIAR

                  ====================================== */}

              {hayAnalisis ? (

                <button

                  type="button"

                  className="source-button source-button-secondary"

                  onClick={

                    reiniciarAnalisisActual

                  }

                >

                  <span className="source-button-icon" aria-hidden="true">↻</span>

                  <span className="source-button-copy">

                    <strong>Reiniciar análisis</strong>

                    <small>Comenzar una sesión nueva</small>

                  </span>

                </button>

              ) : null}

              {/* ======================================

                  MÉTRICAS DE PRUEBA

                  ====================================== */}

              {mostrarBotonMetricas ? (

                <button

                  type="button"

                  onClick={

                    alternarMetricasRendimiento

                  }

                  aria-pressed={

                    mostrarMetricasRendimiento

                  }

                >

                  {mostrarMetricasRendimiento

                    ? "Ocultar métricas"

                    : "Mostrar métricas"}

                </button>

              ) : null}

            </div>

          </section>

        ) : null}

      </div>

      {/* ==============================================

          INPUT OCULTO DE VÍDEO

          ============================================== */}

      <input

        ref={

          inputVideoRef

        }

        type="file"

        accept="video/*"

        onChange={

          seleccionarVideo

        }

        style={{

          display:

            "none"

        }}

      />

      {/* ==============================================

          CÁMARA

          ==============================================

          Importante:

          reinicioAnalisis NO está dentro

          de la key de CameraPreview.

          Así podemos reiniciar los datos

          sin apagar ni volver a crear

          la cámara.

          ============================================== */}

      {mostrarCamara &&

      ejercicioSeleccionado !==

        null ? (

        <CameraPreview

          key={

            ejercicioSeleccionado +

            "-" +

            ladoSeleccionado

          }

          ejercicio={

            ejercicioSeleccionado

          }

          lado={

            ladoSeleccionado

          }

          reinicioId={

            reinicioAnalisis

          }

        />

      ) : null}

      {/* ==============================================

          VÍDEO

          ==============================================

          En vídeo sí añadimos

          reinicioAnalisis a la key.

          De esta manera React crea

          una sesión completamente nueva.

          ============================================== */}

      {urlVideo !==

        null &&

      ejercicioSeleccionado !==

        null ? (

        <VideoPreview

          key={

            ejercicioSeleccionado +

            "-" +

            ladoSeleccionado +

            "-" +

            urlVideo +

            "-" +

            reinicioAnalisis

          }

          ejercicio={

            ejercicioSeleccionado

          }

          lado={

            ladoSeleccionado

          }

          urlVideo={

            urlVideo

          }

          nombreVideo={

            nombreVideo

          }

          visible={

            !mostrarCamara

          }

          mostrarMetricasRendimiento={

            MOSTRAR_BOTON_METRICAS_RENDIMIENTO &&

            mostrarMetricasRendimiento

          }

        />

      ) : null}

        </div>

      </div>

    </main>

  );

}

export default App;
