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

// Pasos del asistente de la pantalla de inicio.
type Paso = 1 | 2 | 3;

// ¿El ejercicio necesita elegir lado? Es la misma condición que usaba mostrarSelectorLado,
// sacada a una función para poder consultarla en el momento de elegir el ejercicio.
function necesitaLado(

  ejercicio: EjercicioId | null

): boolean {

  return (

    ejercicio ===

      "curl" ||

    ejercicio ===

      "sentadilla" ||

    // Ejercicios nuevos de vista lateral: se sigue el lado que mira a la cámara.
    ejercicio ===

      "flexiones" ||

    // Zancada: el lado es el de la pierna delantera.
    ejercicio ===

      "zancada" ||

    // Ejercicios Push / Pull / Legs nuevos: lo indica usaLado en tipos.ts.
    EJERCICIOS.some(function (e) {

      return e.id === ejercicio && e.usaLado === true;

    }));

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
  // ASISTENTE: PASO ACTUAL Y GRUPO VISIBLE (solo interfaz)
  // ==================================================
  // paso: pantalla del asistente que se ve (1 ejercicio, 2 lado, 3 fuente).
  // pasoMaximo: el paso más avanzado alcanzado con la selección actual; hasta él se puede volver pulsando la barra.
  // grupoVisible: pestaña del control segmentado (empuje, tirón o piernas).
  // Nada de esto cambia el análisis: solo decide qué parte de la configuración se muestra.
  const [paso, setPaso] = useState<Paso>(1);
  const [pasoMaximo, setPasoMaximo] = useState<Paso>(1);
  const [grupoVisible, setGrupoVisible] = useState<GrupoEjercicioId>("empuje");
  // Título del paso: recibe el foco al cambiar de paso (teclado y lectores de pantalla).
  const tituloPasoRef = useRef<HTMLHeadingElement | null>(null);
  const enfocarTituloRef = useRef(false);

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
    necesitaLado(ejercicioSeleccionado);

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
  // NAVEGACIÓN DEL ASISTENTE (solo interfaz)
  // ==================================================
  // Cambia de paso y pide enfocar el título del paso nuevo.
  function irAPaso(numero: Paso) {
    enfocarTituloRef.current = true;
    setPaso(numero);
  }
  // Elegir ejercicio: usa seleccionarEjercicio tal cual y avanza al lado (si hace falta) o a la fuente.
  function elegirEjercicio(ejercicio: EjercicioId) {
    seleccionarEjercicio(ejercicio);
    const siguiente: Paso = necesitaLado(ejercicio) ? 2 : 3;
    setPasoMaximo(siguiente);
    irAPaso(siguiente);
  }
  // Elegir lado: usa seleccionarLado tal cual y avanza a la fuente.
  function elegirLado(lado: Lado) {
    seleccionarLado(lado);
    setPasoMaximo(3);
    irAPaso(3);
  }
  // Tras cambiar de paso, el foco va al título del paso nuevo (no en la primera carga).
  useEffect(function () {
    if (enfocarTituloRef.current) {
      enfocarTituloRef.current = false;
      tituloPasoRef.current?.focus();
    }
  }, [paso]);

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

  // ==================================================
  // ASISTENTE DE 3 PASOS (solo interfaz)
  // ==================================================
  // Datos de cada paso para la barra superior. El paso 2 se marca "no necesario" si el ejercicio no usa lado.
  const ladoNoNecesario = ejercicioSeleccionado !== null && !mostrarSelectorLado;
  const PASOS: { numero: Paso; nombre: string; noNecesario: boolean }[] = [
    { numero: 1, nombre: "Ejercicio", noNecesario: false },
    { numero: 2, nombre: "Lado", noNecesario: ladoNoNecesario },
    { numero: 3, nombre: "Fuente", noNecesario: false }
  ];
  const ejercicioActual = EJERCICIOS.find(function (e) { return e.id === ejercicioSeleccionado; }) ?? null;
  const grupoActual = GRUPOS_EJERCICIO.find(function (g) { return g.id === grupoVisible; }) ?? GRUPOS_EJERCICIO[0];

  return (

    <main className="app">

      <div className="app-shell">

        {/* ============================================
            CABECERA COMPACTA
            ============================================ */}
        <header className="app-header">
          <h1 className="app-logo">
            <span className="app-logo-mark" aria-hidden="true" />
            Visión Fit
          </h1>
          <p className="app-tagline">
            Analiza tu técnica en directo o a partir de un vídeo.
          </p>
        </header>

        {/* ============================================
            BARRA DE PASOS
            ============================================
            aria-current="step" marca el paso actual. Los pasos ya alcanzados se pueden
            pulsar para volver; el resto se muestran como texto. */}
        <nav className="wizard-steps" aria-label="Pasos de la configuración">
          <ol>
            {PASOS.map(function (p) {
              const actual = p.numero === paso;
              const completado = !actual && !p.noNecesario && p.numero <= pasoMaximo;
              const clase = "wizard-step" + (actual ? " is-current" : "") + (completado ? " is-done" : "")
                + (p.noNecesario ? " is-skipped" : "");
              const contenido = <>
                <span className="wizard-step-number vf-num" aria-hidden="true">{p.numero}</span>
                <span className="wizard-step-text">
                  <span className="wizard-step-name">{p.nombre}</span>
                  {p.noNecesario ? <span className="wizard-step-note">No necesario</span> : null}
                </span>
              </>;
              return (
                <li key={p.numero} className={clase}>
                  {completado ? (
                    <button type="button" className="wizard-step-control" onClick={function () { irAPaso(p.numero); }}>
                      <span className="vf-sr-only">Volver al paso </span>
                      {contenido}
                    </button>
                  ) : (
                    <span className="wizard-step-control" aria-current={actual ? "step" : undefined}>
                      {contenido}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Resumen de lo elegido (p. ej. "Sentadilla · Derecho"). */}
        <p className="wizard-summary">
          {ejercicioActual === null ? "Elige un ejercicio para empezar." : (
            <>
              <strong>{ejercicioActual.nombre}</strong>
              {mostrarSelectorLado ? " · " + (ladoSeleccionado === "derecho" ? "Derecho" : "Izquierdo") : null}
            </>
          )}
        </p>

        {/* ============================================
            PASO 1: EJERCICIO
            ============================================ */}
        {paso === 1 ? (
          <section className="wizard-panel" aria-labelledby="titulo-paso" key="paso-1">
            <h2 id="titulo-paso" ref={tituloPasoRef} tabIndex={-1}>Elige el ejercicio</h2>
            <p className="wizard-panel-intro">Selecciona qué movimiento quieres analizar.</p>

            {/* Control segmentado: filtra la cuadrícula por grupo. */}
            <div className="segmented" role="group" aria-label="Grupo de ejercicios">
              {GRUPOS_EJERCICIO.map(function (grupo) {
                const activo = grupo.id === grupoVisible;
                return (
                  <button key={grupo.id} type="button" aria-pressed={activo}
                    className={"segmented-option" + (activo ? " is-active" : "")}
                    onClick={function () { setGrupoVisible(grupo.id); }}>
                    <span className="segmented-name">{grupo.nombre}</span>
                    <span className="segmented-english" lang="en">{grupo.nombreIngles}</span>
                  </button>
                );
              })}
            </div>
            <p className="segmented-description">{grupoActual.descripcion}</p>

            {/* Cuadrícula de tarjetas del grupo elegido. */}
            <ul className="exercise-grid" aria-label={"Ejercicios de " + grupoActual.nombre.toLowerCase()}>
              {EJERCICIOS.filter(function (e) { return e.grupo === grupoVisible; }).map(function (ejercicio) {
                const seleccionado = ejercicio.id === ejercicioSeleccionado;
                return (
                  <li key={ejercicio.id}>
                    <button type="button" aria-pressed={seleccionado} disabled={!ejercicio.disponible}
                      className={"choice-card exercise-card" + (seleccionado ? " is-selected" : "")}
                      onClick={function () { elegirEjercicio(ejercicio.id); }}>
                      <span className="choice-card-icon" aria-hidden="true">
                        {obtenerIconoEjercicio(ejercicio.id)}
                      </span>
                      <span className="choice-card-copy">
                        <strong>{ejercicio.nombre}</strong>
                        <span>
                          {ejercicio.disponible ? obtenerDescripcionEjercicio(ejercicio.id) : "Disponible próximamente"}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {/* ============================================
            PASO 2: LADO (solo si el ejercicio lo necesita)
            ============================================ */}
        {paso === 2 && mostrarSelectorLado ? (
          <section className="wizard-panel" aria-labelledby="titulo-paso" key="paso-2">
            <h2 id="titulo-paso" ref={tituloPasoRef} tabIndex={-1}>Elige el lado</h2>
            <p className="wizard-panel-intro">Indica qué lado debe seguir la cámara.</p>
            <div className="side-grid">
              {(["izquierdo", "derecho"] as Lado[]).map(function (lado) {
                const seleccionado = ladoSeleccionado === lado;
                return (
                  <button key={lado} type="button" aria-pressed={seleccionado}
                    className={"choice-card choice-card-large side-card" + (seleccionado ? " is-selected" : "")}
                    onClick={function () { elegirLado(lado); }}>
                    <span className="choice-card-icon choice-card-icon-large" aria-hidden="true">
                      {lado === "izquierdo" ? "←" : "→"}
                    </span>
                    <span className="choice-card-copy">
                      <strong>{lado === "izquierdo" ? "Izquierdo" : "Derecho"}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* ============================================
            PASO 3: FUENTE DEL ANÁLISIS
            ============================================ */}
        {paso === 3 && ejercicioSeleccionado !== null ? (
          <section className={"wizard-panel" + (hayAnalisis ? " is-compact" : "")} aria-labelledby="titulo-paso" key="paso-3">
            <h2 id="titulo-paso" ref={tituloPasoRef} tabIndex={-1}>Configura el análisis</h2>
            <p className="wizard-panel-intro">Elige una fuente para empezar la sesión.</p>
            <div className="source-grid">
              <button type="button" aria-pressed={mostrarCamara}
                className={"choice-card choice-card-large source-card" + (mostrarCamara ? " is-selected" : "")}
                onClick={cambiarCamara}>
                <span className="choice-card-icon choice-card-icon-large" aria-hidden="true">◉</span>
                <span className="choice-card-copy">
                  <strong>{mostrarCamara ? "Cámara activa" : "Usar cámara"}</strong>
                  <span>Analiza el movimiento en directo</span>
                </span>
              </button>
              <button type="button"
                className={"choice-card choice-card-large source-card" + (urlVideo !== null ? " is-selected" : "")}
                onClick={abrirSelectorVideo}>
                <span className="choice-card-icon choice-card-icon-large" aria-hidden="true">▶</span>
                <span className="choice-card-copy">
                  <strong>Subir un vídeo</strong>
                  <span>Analiza una grabación guardada</span>
                </span>
              </button>
            </div>

            {hayAnalisis || mostrarBotonMetricas ? (
              <div className="wizard-actions">
                {hayAnalisis ? (
                  <button type="button" className="vf-button vf-button-secondary" onClick={reiniciarAnalisisActual}>
                    <span aria-hidden="true">↻</span> Reiniciar análisis
                  </button>
                ) : null}
                {mostrarBotonMetricas ? (
                  <button type="button" className="vf-button vf-button-tertiary"
                    onClick={alternarMetricasRendimiento} aria-pressed={mostrarMetricasRendimiento}>
                    {mostrarMetricasRendimiento ? "Ocultar métricas" : "Mostrar métricas"}
                  </button>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : null}

        {/* ==============================================
            INPUT OCULTO DE VÍDEO
            ============================================== */}
        <input ref={inputVideoRef} type="file" accept="video/*" onChange={seleccionarVideo}
          style={{ display: "none" }} />

        {/* ==============================================
            CÁMARA
            ==============================================
            Importante: reinicioAnalisis NO está dentro de la key de CameraPreview.
            Así podemos reiniciar los datos sin apagar ni volver a crear la cámara. */}
        {mostrarCamara && ejercicioSeleccionado !== null ? (
          <CameraPreview
            key={ejercicioSeleccionado + "-" + ladoSeleccionado}
            ejercicio={ejercicioSeleccionado}
            lado={ladoSeleccionado}
            reinicioId={reinicioAnalisis}
          />
        ) : null}

        {/* ==============================================
            VÍDEO
            ==============================================
            En vídeo sí añadimos reinicioAnalisis a la key: React crea una sesión completamente nueva. */}
        {urlVideo !== null && ejercicioSeleccionado !== null ? (
          <VideoPreview
            key={ejercicioSeleccionado + "-" + ladoSeleccionado + "-" + urlVideo + "-" + reinicioAnalisis}
            ejercicio={ejercicioSeleccionado}
            lado={ladoSeleccionado}
            urlVideo={urlVideo}
            nombreVideo={nombreVideo}
            visible={!mostrarCamara}
            mostrarMetricasRendimiento={MOSTRAR_BOTON_METRICAS_RENDIMIENTO && mostrarMetricasRendimiento}
          />
        ) : null}

      </div>

    </main>

  );

}

export default App;
