import DetalleIntento from './DetalleIntento';
import ResultadoIntento from './ResultadoIntento';
// Ejercicios nuevos: pantalla genérica + adaptador por ejercicio.
import EjercicioNuevoCameraPreview from './EjercicioNuevoCameraPreview';
import { ADAPTADORES } from './adaptadoresEjercicios';
import { interrumpirCurl } from '../ejercicios/curl';
import { interrumpirSentadilla } from '../ejercicios/sentadilla';
import { interrumpirPress } from '../ejercicios/pressHombro';
// Importamos los hooks necesarios de React.
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

// Tipo del detector de MediaPipe.
import type {
  PoseLandmarker
} from "@mediapipe/tasks-vision";




// --------------------------------------------------
// UTILIDADES DE DIBUJO
// --------------------------------------------------

import {
  convertirAPixeles,
  dibujarConexion,
  dibujarLandmark,
  esLandmarkValido
} from "../mediapipe/dibujo";


// --------------------------------------------------
// LANDMARKS
// --------------------------------------------------

import {
  LANDMARKS_CURL,
  LANDMARKS_SENTADILLA,
  LANDMARKS_PRESS_HOMBRO
} from "../ejercicios/landmarks";

import type {
  Lado
} from "../ejercicios/landmarks";


// --------------------------------------------------
// CURL
// --------------------------------------------------

import {
  analizarFrameCurl,
  calcularResumenSesion,
  crearEstadoCurl,
  DESPLAZAMIENTO_MAXIMO_CODO,
  DESPLAZAMIENTO_MAXIMO_HOMBRO
} from "../ejercicios/curl";

import type {
  FaseCurl,
  Punto,
  ResultadoRepeticion
} from "../ejercicios/curl";


// --------------------------------------------------
// SENTADILLA
// --------------------------------------------------

import {
  analizarSentadilla,
  calcularAnguloPie,
  calcularResumenSesionSentadilla,
  crearEstadoSentadilla
} from "../ejercicios/sentadilla";

import type {
  FaseSentadilla,
  PuntoSentadilla,
  ResultadoRepeticionSentadilla
} from "../ejercicios/sentadilla";


// --------------------------------------------------
// PRESS DE HOMBRO
// --------------------------------------------------

import {
  analizarPressHombro,
  calcularResumenSesionPress,
  crearEstadoPressHombro
} from "../ejercicios/pressHombro";

import type {
  FasePressHombro,
  PuntoPressHombro,
  ResultadoRepeticionPress
} from "../ejercicios/pressHombro";


// --------------------------------------------------
// EJERCICIOS
// --------------------------------------------------

import type {
  EjercicioId
} from "../ejercicios/tipos";


// --------------------------------------------------
// MÁQUINA DE ESTADOS DE LA SESIÓN
// --------------------------------------------------

import {
  useControlSesion
} from "../sesion/useControlSesion";


// --------------------------------------------------
// INTERFAZ COMPARTIDA DE LA SESIÓN
// --------------------------------------------------

import ControlSesion from "./ControlSesion";

import ResultadoSesion from "./ResultadoSesion";


// --------------------------------------------------
// CÁMARA + MEDIAPIPE COMPARTIDOS
// --------------------------------------------------

import {
  useCamaraPose
} from "../mediapipe/useCamaraPose";


// ==================================================
// MENSAJE DE ERROR DEL SISTEMA
// ==================================================

interface MensajeErrorSistemaProps {
  mensaje: string;
}


// Pantalla de error si no se puede abrir la cámara o cargar MediaPipe.
function MensajeErrorSistema(
  props: MensajeErrorSistemaProps
) {
  return (
    <div className="system-error-screen">

      <div className="system-error-content">

        <div className="system-error-icon">
          ⚠
        </div>


        <h1>
          No se puede iniciar el análisis
        </h1>


        <p>
          {props.mensaje}
        </p>

      </div>

    </div>
  );
}


// ==================================================
// CURL
// ==================================================

interface CurlCameraPreviewProps {
  lado: Lado;

  reinicioId: number;
}


// CURL CON CÁMARA EN DIRECTO. Estructura: referencias (vídeo, canvas, detector, estado del curl),
// estados de la interfaz (contador, ángulo, mensajes, historial), control de sesión (cuenta atrás),
// bucle analizarFrame, y useCamaraPose para abrir la webcam y cargar MediaPipe.
function CurlCameraPreview(
  props: CurlCameraPreviewProps
) {
  // Índices de MediaPipe del lado elegido (izquierdo o derecho), definidos en landmarks.ts.
  const landmarksCurl =
    LANDMARKS_CURL[
      props.lado
    ];


  // ==================================================
  // REFERENCIAS
  // ==================================================

  const videoRef =
    useRef<HTMLVideoElement | null>(
      null
    );


  const canvasRef =
    useRef<HTMLCanvasElement | null>(
      null
    );


  const poseLandmarkerRef =
    useRef<PoseLandmarker | null>(
      null
    );


  const animationFrameRef =
    useRef<number | null>(
      null
    );


  const estadoCurlRef =
    useRef(
      crearEstadoCurl()
    );


  const verdeHastaRef =
    useRef<number>(
      0
    );


  const ultimaActualizacionUIRef =
    useRef<number>(
      0
    );



  // ==================================================
  // ESTADOS
  // ==================================================

  const [
    repeticiones,
    setRepeticiones
  ] =
    useState<number>(
      0
    );


  const [
    anguloActual,
    setAnguloActual
  ] =
    useState<number>(
      0
    );


  const [
    faseActual,
    setFaseActual
  ] =
    useState<FaseCurl>(
      "abajo"
    );


  const [
    feedback,
    setFeedback
  ] =
    useState<string>(
      "Colócate frente a la cámara"
    );


  const [
    feedbackCodo,
    setFeedbackCodo
  ] =
    useState<string>(
      "Extiende el brazo para calibrar el codo"
    );


  const [
    feedbackHombro,
    setFeedbackHombro
  ] =
    useState<string>(
      "Extiende el brazo para calibrar el tronco"
    );


  const [
    desplazamientoCodo,
    setDesplazamientoCodo
  ] =
    useState<number | null>(
      null
    );


  const [
    desplazamientoHombro,
    setDesplazamientoHombro
  ] =
    useState<number | null>(
      null
    );


  const [
    historial,
    setHistorial
  ] =
    useState<
      ResultadoRepeticion[]
    >(
      []
    );


  const [
    errorSistema,
    setErrorSistema
  ] =
    useState<string | null>(
      null
    );


  // Control compartido del flujo de la sesión.
  const {
    estadoSesion,
    estadoSesionRef,
    cuentaAtras,
    empezarAnalisis,
    finalizarAnalisis,
    prepararReinicioSesion,
    reiniciarSesion
  } =
    useControlSesion();


  // ==================================================
  // RESUMEN
  // ==================================================

  const resumenSesion =
    calcularResumenSesion(
      historial
    );


  // ==================================================
  // REINICIAR SESIÓN
  // ==================================================

  useEffect(
    function () {
      // Reiniciamos inmediatamente
      // el estado interno que no provoca
      // un render de React.
      estadoCurlRef.current =
        crearEstadoCurl();


      verdeHastaRef.current =
        0;


      ultimaActualizacionUIRef.current =
        0;


      // Bloqueamos inmediatamente el análisis
      // y cancelamos una posible cuenta atrás.
      prepararReinicioSesion();


      // Los estados de React se reinician
      // de forma asíncrona.
      //
      // Así evitamos realizar varios setState()
      // de forma síncrona dentro del efecto,
      // que es lo que marca ESLint con
      // react-hooks/set-state-in-effect.
      const temporizadorReinicio =
        window.setTimeout(
          function () {
            setRepeticiones(
              0
            );


            setAnguloActual(
              0
            );


            setFaseActual(
              "abajo"
            );


            setFeedback(
              "Colócate frente a la cámara"
            );


            setFeedbackCodo(
              "Extiende el brazo para calibrar el codo"
            );


            setFeedbackHombro(
              "Extiende el brazo para calibrar el tronco"
            );


            setDesplazamientoCodo(
              null
            );


            setDesplazamientoHombro(
              null
            );


            setHistorial(
              []
            );


            // La máquina vuelve al estado inicial
            // sin apagar la cámara.
            reiniciarSesion();
          },
          0
        );


      return function cancelarReinicioPendiente() {
        window.clearTimeout(
          temporizadorReinicio
        );
      };

    },
    [
      prepararReinicioSesion,
      reiniciarSesion,
      props.reinicioId
    ]
  );


  // ==================================================
  // FEEDBACK VERDE
  // ==================================================

  const activarFeedbackVerde =
    useCallback(
      function activarFeedbackVerdeCallback() {
    verdeHastaRef.current =
      performance.now() +
      300;
      },
      []
    );


  // ==================================================
  // DIBUJAR BRAZO
  // ==================================================

  const dibujarBrazo =
    useCallback(
      function dibujarBrazoCallback(
    contexto:
      CanvasRenderingContext2D,
    hombro:
      Punto,
    codo:
      Punto,
    muneca:
      Punto
  ) {
    const verdeActivo =
      performance.now() <
      verdeHastaRef.current;


    dibujarConexion(
      contexto,
      hombro,
      codo,
      verdeActivo
    );


    dibujarConexion(
      contexto,
      codo,
      muneca,
      verdeActivo
    );


    dibujarLandmark(
      contexto,
      hombro,
      verdeActivo
    );


    dibujarLandmark(
      contexto,
      codo,
      verdeActivo
    );


    dibujarLandmark(
      contexto,
      muneca,
      verdeActivo
    );
      },
      []
    );


  // ==================================================
  // ANALIZAR FRAME
  // ==================================================

  // BUCLE DE ANÁLISIS DE UN FOTOGRAMA (se repite unas 30 veces por segundo):
  // 1) espera a que haya vídeo, canvas y detector  2) ajusta el canvas al tamaño del vídeo
  // 3) MediaPipe detecta los 33 puntos (detectForVideo)  4) se pasan a píxeles
  // 5) si la sesión está "analizando", el analizador del ejercicio actualiza el estado  6) se dibuja el esqueleto
  // 7) requestAnimationFrame programa el siguiente fotograma
  const analizarFrame =
    useCallback(
      function analizarFrameCallback(
    timestamp: number
  ) {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      !poseLandmarkerRef.current
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    const video =
      videoRef.current;


    const canvas =
      canvasRef.current;


    const poseLandmarker =
      poseLandmarkerRef.current;


    // Si el vídeo aún no tiene imagen (readyState < 2), se espera al siguiente fotograma.
    if (
      video.readyState <
      2
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    // El canvas toma el tamaño real del vídeo para que los píxeles del dibujo coincidan con la imagen.
    if (
      canvas.width !==
        video.videoWidth ||
      canvas.height !==
        video.videoHeight
    ) {
      canvas.width =
        video.videoWidth;


      canvas.height =
        video.videoHeight;
    }


    const contexto =
      canvas.getContext(
        "2d"
      );


    if (
      !contexto
    ) {
      return;
    }


    // Se borra el dibujo del fotograma anterior.
    contexto.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );


    try {
      // MediaPipe: puntos del cuerpo en este fotograma. resultado.landmarks[0] son los 33 puntos de la persona (x, y de 0 a 1).
      const resultado =
        poseLandmarker.detectForVideo(
          video,
          timestamp
        );
      // Si durante el análisis se pierde algún punto necesario, se interrumpe el intento en curso.
      const seguimiento = resultado.landmarks[0];
      if (estadoSesionRef.current === "analizando" && (!seguimiento || ![landmarksCurl.hombro, landmarksCurl.codo, landmarksCurl.muneca].every(indice => seguimiento[indice] && esLandmarkValido(seguimiento[indice])))) {
        interrumpirCurl(estadoCurlRef.current);
        setFeedback('Seguimiento perdido. Extiende el brazo para reanudar.');
        setFaseActual('abajo');
      }



      if (
        resultado.landmarks.length >
        0
      ) {
        const landmarks =
          resultado.landmarks[0];


        const hombroNormalizado =
          landmarks[
            landmarksCurl.hombro
          ];


        const codoNormalizado =
          landmarks[
            landmarksCurl.codo
          ];


        const munecaNormalizada =
          landmarks[
            landmarksCurl.muneca
          ];


        const caderaNormalizada =
          landmarks[
            landmarksCurl.cadera
          ];


        if (
          hombroNormalizado &&
          codoNormalizado &&
          munecaNormalizada &&
          esLandmarkValido(
            hombroNormalizado
          ) &&
          esLandmarkValido(
            codoNormalizado
          ) &&
          esLandmarkValido(
            munecaNormalizada
          )
        ) {
          // Puntos válidos: se pasan de coordenadas normalizadas (0-1) a píxeles del canvas.
          const hombro =
            convertirAPixeles(
              hombroNormalizado,
              canvas
            );


          const codo =
            convertirAPixeles(
              codoNormalizado,
              canvas
            );


          const muneca =
            convertirAPixeles(
              munecaNormalizada,
              canvas
            );


          let cadera:
            Punto | null =
            null;


          if (
            caderaNormalizada &&
            esLandmarkValido(
              caderaNormalizada
            )
          ) {
            cadera =
              convertirAPixeles(
                caderaNormalizada,
                canvas
              );
          }


          // Durante la preparación seguimos detectando
          // y dibujando el brazo, pero NO dejamos que
          // analizarFrameCurl modifique la sesión.
          if (
            estadoSesionRef.current ===
            "analizando"
          ) {
            // El analizador del ejercicio procesa este fotograma: ángulo, fase, conteo y avisos.
            const analisis =
              analizarFrameCurl(
                estadoCurlRef.current,
                hombro,
                codo,
                muneca,
                cadera
              );


            // Al cambiar de fase, el esqueleto se pone verde un momento.
            if (
              analisis.cambioFase
            ) {
            activarFeedbackVerde();


            setFaseActual(
              analisis.fase
            );
          }


          // Si se ha sumado una repetición, se actualiza el contador en pantalla.
          if (
            analisis.repeticionSumada
          ) {
            setRepeticiones(
              estadoCurlRef.current
                .repeticiones
            );
          }


          // Si se ha cerrado un intento, se añade al historial que se ve en pantalla.
          if (
            analisis.repeticionFinalizada !==
            null
          ) {
            const repeticionFinalizada =
              analisis
                .repeticionFinalizada;


            setHistorial(
              function (
                historialAnterior
              ) {
                return [
                  ...historialAnterior,
                  repeticionFinalizada
                ];
              }
            );
          }


          // La interfaz (ángulo, mensajes) se actualiza como mucho cada 100 ms para no recargar React en cada fotograma.
          if (
            timestamp -
              ultimaActualizacionUIRef
                .current >=
            100
          ) {
            setAnguloActual(
              Math.round(
                analisis.anguloCodo
              )
            );


            setFaseActual(
              analisis.fase
            );


            setFeedback(
              analisis
                .feedbackMovimiento
            );


            setFeedbackCodo(
              analisis
                .feedbackCodo
            );


            setFeedbackHombro(
              analisis
                .feedbackHombro
            );


            if (
              analisis
                .desplazamientoCodo !==
              null
            ) {
              setDesplazamientoCodo(
                Math.round(
                  analisis
                    .desplazamientoCodo *
                  100
                )
              );

            } else {
              setDesplazamientoCodo(
                null
              );
            }


            if (
              analisis
                .desplazamientoHombro !==
              null
            ) {
              setDesplazamientoHombro(
                Math.round(
                  analisis
                    .desplazamientoHombro *
                  100
                )
              );

            } else {
              setDesplazamientoHombro(
                null
              );
            }


              ultimaActualizacionUIRef
                .current =
                timestamp;
            }
          }


          // El brazo se dibuja siempre, incluso
          // durante la preparación y la cuenta atrás.
          dibujarBrazo(
            contexto,
            hombro,
            codo,
            muneca
          );
        }
      }

    // Si MediaPipe falla en un fotograma, se registra en consola y el bucle continúa.
    } catch (error) {
      console.error(
        "Error analizando curl:",
        error
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrameCallback
      );
      },
      [
        activarFeedbackVerde,
        dibujarBrazo,
        estadoSesionRef,
        landmarksCurl
      ]
    );



  // Arranca el bucle de análisis (cancela antes uno anterior si existía).
  const iniciarAnalisis =
    useCallback(
      function iniciarAnalisisCallback() {
    if (
      !poseLandmarkerRef.current
    ) {
      return;
    }


    if (
      animationFrameRef.current !==
      null
    ) {
      cancelAnimationFrame(
        animationFrameRef.current
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrame
      );
      },
      [
        analizarFrame
      ]
    );



  // Cuando el <video> de la webcam ya tiene imagen, se arranca el análisis.
  function videoPreparado() {
    iniciarAnalisis();
  }


  // ==================================================
  // PREPARACIÓN DEL CURL
  // ==================================================

  function empezarAnalisisCurl() {
    empezarAnalisis(
      function prepararCurlParaAnalisis() {
        // El ejercicio empieza desde un estado
        // interno completamente limpio.
        estadoCurlRef.current =
          crearEstadoCurl();


        verdeHastaRef.current =
          0;


        ultimaActualizacionUIRef.current =
          0;
      }
    );
  }


  // ==================================================
  // FINALIZAR ANÁLISIS DEL CURL
  // ==================================================

  function finalizarAnalisisCurl() {
    finalizarAnalisis(
      function limpiarCurlAlFinalizar() {
        // Eliminamos cualquier feedback verde
        // que pudiera seguir activo.
        verdeHastaRef.current =
          0;
      }
    );
  }


  // ==================================================
  // CÁMARA Y MEDIAPIPE
  // ==================================================

  // La inicialización y la limpieza de la webcam
  // y de MediaPipe ya no viven dentro del Curl.
  //
  // El hook compartido se encarga de:
  // - pedir permisos de cámara;
  // - conectar el stream al <video>;
  // - crear PoseLandmarker;
  // - iniciar el bucle cuando todo está preparado;
  // - detener tracks y requestAnimationFrame al salir;
  // - traducir los errores a mensajes visibles.
  //
  // La lógica específica del Curl sigue estando
  // completamente dentro de este componente.
  useCamaraPose({
    videoRef,
    poseLandmarkerRef,
    animationFrameRef,
    iniciarAnalisis,
    setErrorSistema,
    nombreEjercicio: "curl"
  });


  if (
    errorSistema !==
    null
  ) {
    return (
      <MensajeErrorSistema
        mensaje={
          errorSistema
        }
      />
    );
  }


  // ==================================================
  // INTERFAZ CURL
  // ==================================================

  return (
    <div className="vision-fit-layout">

      <div className="vision-fit-camera-column">

        <div className="camera-container">

          <video
            ref={
              videoRef
            }

            autoPlay

            playsInline

            onLoadedData={
              videoPreparado
            }

            className="camera-video"
          />


          <canvas
            ref={
              canvasRef
            }

            className="camera-canvas"
          />

        </div>

      </div>


      <div className="vision-fit-data-column">

        <ControlSesion
          estadoSesion={estadoSesion}
          cuentaAtras={cuentaAtras}
          etiquetaPreparacion="Preparación"
          tituloPreparacion="Antes de empezar"
          introduccion="Colócate correctamente antes de iniciar el análisis del curl."
          instrucciones={[
            "Colócate de lado a la cámara.",
            `Mantén visibles hombro, codo y muñeca del brazo ${props.lado}.`,
            "Intenta que la cadera también sea visible para analizar el tronco.",
            "Empieza con el brazo completamente extendido."
          ]}
          etiquetaDetalle="Lado seleccionado"
          valorDetalle={
            props.lado ===
            "derecho"
              ? "Derecho"
              : "Izquierdo"
          }
          mensajeCuentaAtras="Mantén el brazo extendido. El análisis comenzará al terminar la cuenta atrás."
          totalRepeticiones={resumenSesion.total}
          onEmpezar={empezarAnalisisCurl}
          onFinalizar={finalizarAnalisisCurl}
        >
                  <div className="analysis-section-header">

                    <div>

                      <span className="analysis-section-label">
                        Análisis en tiempo real
                      </span>


                      <h2>
                        Feedback actual
                      </h2>

                    </div>


                    <div className="analysis-repetition-counter" aria-live="polite" aria-atomic="true">

                      <span>
                        Repeticiones
                      </span>


                      <strong key={repeticiones}>
                        {repeticiones}
                      </strong>

                    </div>

                  </div>


                  <div className="analysis-metrics-grid">

                    <div className="analysis-metric">

                      <span>
                        Fase
                      </span>


                      <strong>
                        {faseActual}
                      </strong>

                    </div>


                    <div className="analysis-metric">

                      <span>
                        Ángulo del codo
                      </span>


                      <strong>
                        {anguloActual}°
                      </strong>

                    </div>

                  </div>


                  <div className="analysis-feedback-main">

                    <span>
                      Movimiento
                    </span>


                    <strong>
                      {feedback}
                    </strong>

                  </div>


                  <div className="analysis-technique">

                    <h3>
                      Técnica
                    </h3>


                    <div className="analysis-technique-item">

                      <div>

                        <strong>
                          Codo
                        </strong>


                        <p>
                          {feedbackCodo}
                        </p>

                      </div>


                      <span>
                        {desplazamientoCodo ===
                        null
                          ? "--"
                          : desplazamientoCodo +
                            " %"}
                      </span>

                    </div>


                    <div className="analysis-technique-item">

                      <div>

                        <strong>
                          Tronco
                        </strong>


                        <p>
                          {feedbackHombro}
                        </p>

                      </div>


                      <span>
                        {desplazamientoHombro ===
                        null
                          ? "--"
                          : desplazamientoHombro +
                            " %"}
                      </span>

                    </div>


                    <div className="analysis-limits">

                      <small>
                        Límite codo:{" "}
                        {Math.round(
                          DESPLAZAMIENTO_MAXIMO_CODO *
                            100
                        )}
                        %
                      </small>


                      <small>
                        Límite tronco:{" "}
                        {Math.round(
                          DESPLAZAMIENTO_MAXIMO_HOMBRO *
                            100
                        )}
                        %
                      </small>

                    </div>

                  </div>


                  

                
        </ControlSesion>


        {(estadoSesion ===
          "analizando" ||
          estadoSesion ===
          "finalizado") && (

          <ResultadoSesion
            finalizado={
              estadoSesion ===
              "finalizado"
            }
            total={resumenSesion.total}
            correctas={resumenSesion.correctas}
            porcentajeCorrectas={
              resumenSesion.porcentajeCorrectas
            }
            metricas={[
              {
                etiqueta: "Errores de codo",
                valor: resumenSesion.erroresCodo
              },
              {
                etiqueta: "Balanceo tronco",
                valor: resumenSesion.erroresTronco
              },
              { etiqueta: "Rango incompleto", valor: resumenSesion.erroresRango },
              { etiqueta: "Recorridos completos", valor: resumenSesion.completas },
              { etiqueta: "Evaluación parcial", valor: resumenSesion.noEvaluadas }
            ]}
            errorPrincipal={
              resumenSesion.total === 0
                ? "Sin datos"
                : resumenSesion.errorMasFrecuente
            }
            hayHistorial={
              historial.length > 0
            }
          >

            {historial.map(
              function (
                repeticion
              ) {
                return (
                  <div
                    key={repeticion.numero}
                    className="analysis-history-item"
                  >

                    <span className="analysis-history-number">
                      Intento {repeticion.numero}
                    </span>


                    <strong>
                      <ResultadoIntento texto={repeticion.resultado} />
                    </strong>
                      <DetalleIntento registro={repeticion} />

                  </div>
                );
              }
            )}

          </ResultadoSesion>

        )}

      </div>

    </div>
  );
}


// ==================================================
// SENTADILLA
// ==================================================

interface SentadillaCameraPreviewProps {
  lado: Lado;

  reinicioId: number;
}


// SENTADILLA CON CÁMARA EN DIRECTO. Misma estructura que el curl, con rodilla, tronco y talón.
function SentadillaCameraPreview(
  props: SentadillaCameraPreviewProps
) {
  // Índices de MediaPipe del lado elegido (izquierdo o derecho), definidos en landmarks.ts.
  const landmarksSentadilla =
    LANDMARKS_SENTADILLA[
      props.lado
    ];


  // ==================================================
  // REFERENCIAS
  // ==================================================

  const videoRef =
    useRef<HTMLVideoElement | null>(
      null
    );


  const canvasRef =
    useRef<HTMLCanvasElement | null>(
      null
    );


  const poseLandmarkerRef =
    useRef<PoseLandmarker | null>(
      null
    );


  const animationFrameRef =
    useRef<number | null>(
      null
    );


  const estadoSentadillaRef =
    useRef(
      crearEstadoSentadilla()
    );


  const verdeHastaRef =
    useRef<number>(
      0
    );



  // ==================================================
  // ESTADOS
  // ==================================================

  const [
    repeticiones,
    setRepeticiones
  ] =
    useState<number>(
      0
    );


  const [
    anguloRodilla,
    setAnguloRodilla
  ] =
    useState<number>(
      0
    );


  const [
    inclinacionTronco,
    setInclinacionTronco
  ] =
    useState<number | null>(
      null
    );


  // Medida del pie para comprobar su detección en cámara.
  const [anguloPie, setAnguloPie] = useState<number | null>(null);
  const [mensajePie, setMensajePie] = useState<string>(
    "Pulsa Empezar análisis para medir el pie"
  );

  const [
    fase,
    setFase
  ] =
    useState<FaseSentadilla>(
      "arriba"
    );


  const [
    feedback,
    setFeedback
  ] =
    useState<string>(
      "Colócate de forma que se vea la pierna completa"
    );


  const [
    feedbackTronco,
    setFeedbackTronco
  ] =
    useState<string>(
      "Esperando detección"
    );


  const [
    mensaje,
    setMensaje
  ] =
    useState<string>(
      "Esperando detección"
    );


  const [
    mensajeTronco,
    setMensajeTronco
  ] =
    useState<string>(
      "Esperando detección"
    );


  const [
    historial,
    setHistorial
  ] =
    useState<
      ResultadoRepeticionSentadilla[]
    >(
      []
    );


  const [
    errorSistema,
    setErrorSistema
  ] =
    useState<string | null>(
      null
    );


  // Control compartido del flujo de la sesión.
  const {
    estadoSesion,
    estadoSesionRef,
    cuentaAtras,
    empezarAnalisis,
    finalizarAnalisis,
    prepararReinicioSesion,
    reiniciarSesion
  } =
    useControlSesion();


  // ==================================================
  // RESUMEN
  // ==================================================

  const resumen =
    calcularResumenSesionSentadilla(
      historial
    );


  // ==================================================
  // REINICIAR SESIÓN
  // ==================================================

  useEffect(
    function () {
      // Reiniciamos primero
      // el estado interno del ejercicio.
      estadoSentadillaRef.current =
        crearEstadoSentadilla();


      verdeHastaRef.current =
        0;


      // Bloqueamos inmediatamente el análisis
      // y cancelamos una posible cuenta atrás.
      prepararReinicioSesion();


      // Posponemos los setState()
      // para no ejecutarlos de forma
      // síncrona dentro del efecto.
      const temporizadorReinicio =
        window.setTimeout(
          function () {
            setRepeticiones(
              0
            );


            setAnguloRodilla(
              0
            );


            setInclinacionTronco(
              null
            );

            setAnguloPie(null);
            setMensajePie("Pulsa Empezar análisis para medir el pie");


            setFase(
              "arriba"
            );


            setFeedback(
              "Colócate de forma que se vea la pierna completa"
            );


            setFeedbackTronco(
              "Esperando detección"
            );


            setMensaje(
              "Esperando detección"
            );


            setMensajeTronco(
              "Esperando detección"
            );


            setHistorial(
              []
            );


            // La máquina vuelve al estado inicial
            // sin apagar la cámara.
            reiniciarSesion();
          },
          0
        );


      return function cancelarReinicioPendiente() {
        window.clearTimeout(
          temporizadorReinicio
        );
      };

    },
    [
      prepararReinicioSesion,
      reiniciarSesion,
      props.reinicioId
    ]
  );


  // ==================================================
  // DIBUJAR CUERPO
  // ==================================================

  const dibujarCuerpo =
    useCallback(
      function dibujarCuerpoCallback(
    contexto:
      CanvasRenderingContext2D,
    hombro:
      PuntoSentadilla | null,
    cadera:
      PuntoSentadilla,
    rodilla:
      PuntoSentadilla,
    tobillo:
      PuntoSentadilla,
    verde:
      boolean
  ) {
    if (
      hombro !==
      null
    ) {
      dibujarConexion(
        contexto,
        hombro,
        cadera,
        verde
      );


      dibujarLandmark(
        contexto,
        hombro,
        verde
      );
    }


    dibujarConexion(
      contexto,
      cadera,
      rodilla,
      verde
    );


    dibujarConexion(
      contexto,
      rodilla,
      tobillo,
      verde
    );


    dibujarLandmark(
      contexto,
      cadera,
      verde
    );


    dibujarLandmark(
      contexto,
      rodilla,
      verde
    );


    dibujarLandmark(
      contexto,
      tobillo,
      verde
    );
      },
      []
    );


  // ==================================================
  // ANALIZAR FRAME
  // ==================================================

  // BUCLE DE ANÁLISIS DE UN FOTOGRAMA (se repite unas 30 veces por segundo):
  // 1) espera a que haya vídeo, canvas y detector  2) ajusta el canvas al tamaño del vídeo
  // 3) MediaPipe detecta los 33 puntos (detectForVideo)  4) se pasan a píxeles
  // 5) si la sesión está "analizando", el analizador del ejercicio actualiza el estado  6) se dibuja el esqueleto
  // 7) requestAnimationFrame programa el siguiente fotograma
  const analizarFrame =
    useCallback(
      function analizarFrameCallback(
    timestamp: number
  ) {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      !poseLandmarkerRef.current
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    const video =
      videoRef.current;


    const canvas =
      canvasRef.current;


    // Si el vídeo aún no tiene imagen (readyState < 2), se espera al siguiente fotograma.
    if (
      video.readyState <
      2
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    // El canvas toma el tamaño real del vídeo para que los píxeles del dibujo coincidan con la imagen.
    if (
      canvas.width !==
        video.videoWidth ||
      canvas.height !==
        video.videoHeight
    ) {
      canvas.width =
        video.videoWidth;


      canvas.height =
        video.videoHeight;
    }


    const contexto =
      canvas.getContext(
        "2d"
      );


    if (
      !contexto
    ) {
      return;
    }


    // Se borra el dibujo del fotograma anterior.
    contexto.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );


    try {
      const resultado =
        poseLandmarkerRef.current.detectForVideo(
          video,
          timestamp
        );
      // Si durante el análisis se pierde algún punto necesario, se interrumpe el intento en curso.
      const seguimiento = resultado.landmarks[0];
      if (estadoSesionRef.current === "analizando" && (!seguimiento || ![landmarksSentadilla.cadera, landmarksSentadilla.rodilla, landmarksSentadilla.tobillo].every(indice => seguimiento[indice] && esLandmarkValido(seguimiento[indice])))) {
        interrumpirSentadilla(estadoSentadillaRef.current);
        setFeedback('Seguimiento perdido. Ponte de pie para reanudar.');
        setFase('arriba');
      }



      if (
        resultado.landmarks.length >
        0
      ) {
        const landmarks =
          resultado.landmarks[0];


        const hombroNormalizado =
          landmarks[
            landmarksSentadilla.hombro
          ];


        const caderaNormalizada =
          landmarks[
            landmarksSentadilla.cadera
          ];


        const rodillaNormalizada =
          landmarks[
            landmarksSentadilla.rodilla
          ];


        const tobilloNormalizado =
          landmarks[
            landmarksSentadilla.tobillo
          ];


        if (
          caderaNormalizada &&
          rodillaNormalizada &&
          tobilloNormalizado &&
          esLandmarkValido(
            caderaNormalizada
          ) &&
          esLandmarkValido(
            rodillaNormalizada
          ) &&
          esLandmarkValido(
            tobilloNormalizado
          )
        ) {
          // Puntos válidos: se pasan de coordenadas normalizadas (0-1) a píxeles del canvas.
          const cadera =
            convertirAPixeles(
              caderaNormalizada,
              canvas
            );


          const rodilla =
            convertirAPixeles(
              rodillaNormalizada,
              canvas
            );


          const tobillo =
            convertirAPixeles(
              tobilloNormalizado,
              canvas
            );


          const puntoTalon = landmarks[landmarksSentadilla.talon];
          const puntoPuntaPie = landmarks[landmarksSentadilla.puntaPie];
          const talonParaDibujo = esLandmarkValido(puntoTalon)
            ? convertirAPixeles(puntoTalon, canvas)
            : null;
          const puntaParaDibujo = esLandmarkValido(puntoPuntaPie)
            ? convertirAPixeles(puntoPuntaPie, canvas)
            : null;
          const anguloPieActual = calcularAnguloPie(talonParaDibujo, puntaParaDibujo, rodilla, tobillo);

          let hombro:
            PuntoSentadilla | null =
            null;


          if (
            hombroNormalizado &&
            esLandmarkValido(
              hombroNormalizado
            )
          ) {
            hombro =
              convertirAPixeles(
                hombroNormalizado,
                canvas
              );
          }


          // Durante la preparación seguimos
          // detectando y dibujando el cuerpo,
          // pero no dejamos que la lógica
          // de la sentadilla modifique la sesión.
          if (
            estadoSesionRef.current ===
            "analizando"
          ) {
            if (
              hombro !==
              null
            ) {
              setMensajeTronco(
                "Tronco detectado correctamente"
              );

            } else {
              setMensajeTronco(
                "Asegúrate de que se vea el hombro"
              );
            }


            const profundidadAntes =
              estadoSentadillaRef
                .current
                .profundidadAlcanzada;


            // El analizador del ejercicio procesa este fotograma: ángulo, fase, conteo y avisos.
            const analisis =
              analizarSentadilla(
                estadoSentadillaRef.current,
                hombro,
                cadera,
                rodilla,
                tobillo,
                anguloPieActual
              );


            const profundidadDespues =
              estadoSentadillaRef
                .current
                .profundidadAlcanzada;


            if (
              !profundidadAntes &&
              profundidadDespues
            ) {
              verdeHastaRef.current =
                timestamp +
                300;
            }


            // Si se ha sumado una repetición, se actualiza el contador en pantalla.
            if (
              analisis.repeticionSumada
            ) {
              verdeHastaRef.current =
                timestamp +
                300;
            }


            const mostrarVerde =
              timestamp <
              verdeHastaRef.current;


            setAnguloRodilla(
              Math.round(
                analisis.anguloRodilla
              )
            );


            if (
              analisis.inclinacionTronco !==
              null
            ) {
              setInclinacionTronco(
                Math.round(
                  analisis.inclinacionTronco
                )
              );

            } else {
              setInclinacionTronco(
                null
              );
            }


            setFase(
              analisis.fase
            );


            setFeedback(
              analisis.feedbackMovimiento
            );


            setAnguloPie(anguloPieActual === null ? null : Math.round(anguloPieActual));
            setMensajePie(analisis.feedbackPie);

            setFeedbackTronco(
              analisis.feedbackTronco
            );


            setMensaje(
              "Pierna detectada correctamente"
            );


            // Si se ha sumado una repetición, se actualiza el contador en pantalla.
            if (
              analisis.repeticionSumada
            ) {
              setRepeticiones(
                analisis.repeticiones
              );


              setHistorial(
                [
                  ...analisis.historial
                ]
              );
            }


            dibujarCuerpo(
              contexto,
              hombro,
              cadera,
              rodilla,
              tobillo,
              mostrarVerde
            );

          } else {
            // Antes de empezar solo dibujamos
            // los landmarks para facilitar
            // la colocación del usuario.
            dibujarCuerpo(
              contexto,
              hombro,
              cadera,
              rodilla,
              tobillo,
              false
            );
          }

          // Dibujamos el pie también durante la preparación.
          if (talonParaDibujo && puntaParaDibujo) {
            const verdePie =
              estadoSesionRef.current === "analizando" &&
              timestamp < verdeHastaRef.current;

            // Conectamos tobillo-talón y talón-punta del pie.
            dibujarConexion(contexto, tobillo, talonParaDibujo, verdePie);
            dibujarConexion(contexto, talonParaDibujo, puntaParaDibujo, verdePie);
            dibujarLandmark(contexto, talonParaDibujo, verdePie);
            dibujarLandmark(contexto, puntaParaDibujo, verdePie);
          }

        } else if (
          estadoSesionRef.current ===
          "analizando"
        ) {
          setAnguloPie(null);
          setMensajePie("Muestra la pierna y el pie completos");
          setMensaje(
            "Asegúrate de que se vea la pierna completa"
          );
        }
      } else if (estadoSesionRef.current === "analizando") {
        setAnguloPie(null);
        setMensajePie("No se detecta el cuerpo");
      }

    } catch (error) {
      if (estadoSesionRef.current === "analizando") {
        setAnguloPie(null);
        setMensajePie("No se pudo medir el pie en este frame");
      }
      console.error(
        "Error analizando sentadilla:",
        error
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrameCallback
      );
      },
      [
        dibujarCuerpo,
        estadoSesionRef,
        landmarksSentadilla
      ]
    );



  // Arranca el bucle de análisis (cancela antes uno anterior si existía).
  const iniciarAnalisis =
    useCallback(
      function iniciarAnalisisCallback() {
    if (
      !poseLandmarkerRef.current
    ) {
      return;
    }


    if (
      animationFrameRef.current !==
      null
    ) {
      cancelAnimationFrame(
        animationFrameRef.current
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrame
      );
      },
      [
        analizarFrame
      ]
    );



  // Cuando el <video> de la webcam ya tiene imagen, se arranca el análisis.
  function videoPreparado() {
    iniciarAnalisis();
  }


  // ==================================================
  // PREPARACIÓN DE LA SENTADILLA
  // ==================================================

  function empezarAnalisisSentadilla() {
    empezarAnalisis(
      function prepararSentadillaParaAnalisis() {
        // La sentadilla comienza desde un estado
        // interno completamente limpio.
        estadoSentadillaRef.current =
          crearEstadoSentadilla();


        verdeHastaRef.current =
          0;

        setAnguloPie(null);
        setMensajePie("Esperando detección del pie");
      }
    );
  }


  // ==================================================
  // FINALIZAR ANÁLISIS DE LA SENTADILLA
  // ==================================================

  function finalizarAnalisisSentadilla() {
    finalizarAnalisis(
      function limpiarSentadillaAlFinalizar() {
        // Quitamos cualquier feedback verde
        // que pudiera seguir activo.
        verdeHastaRef.current =
          0;
      }
    );
  }


  // ==================================================
  // CÁMARA Y MEDIAPIPE
  // ==================================================

  // Reutilizamos el mismo hook de cámara y MediaPipe
  // que ya se validó previamente con el Curl.
  //
  // Sentadilla mantiene aquí únicamente su lógica
  // específica de landmarks, ángulos y repeticiones.
  useCamaraPose({
    videoRef,
    poseLandmarkerRef,
    animationFrameRef,
    iniciarAnalisis,
    setErrorSistema,
    nombreEjercicio: "sentadilla"
  });


  if (
    errorSistema !==
    null
  ) {
    return (
      <MensajeErrorSistema
        mensaje={
          errorSistema
        }
      />
    );
  }


  // ==================================================
  // INTERFAZ SENTADILLA
  // ==================================================

  return (
    <div className="vision-fit-layout">

      <div className="vision-fit-camera-column">

        <div className="camera-container">

          <video
            ref={
              videoRef
            }

            autoPlay

            playsInline

            onLoadedData={
              videoPreparado
            }

            className="camera-video"
          />


          <canvas
            ref={
              canvasRef
            }

            className="camera-canvas"
          />

        </div>

      </div>


      <div className="vision-fit-data-column">

        <ControlSesion
          estadoSesion={estadoSesion}
          cuentaAtras={cuentaAtras}
          etiquetaPreparacion="Antes de empezar"
          tituloPreparacion="Preparación"
          introduccion="Colócate correctamente antes de iniciar el análisis de la sentadilla."
          instrucciones={[
            "Colócate de lado a la cámara.",
            `Mantén visibles hombro, cadera, rodilla, tobillo y el pie completo del lado ${props.lado}.`,
            "Deja suficiente espacio para que la cámara vea el movimiento completo.",
            "Empieza de pie, con la pierna extendida."
          ]}
          etiquetaDetalle="Lado seleccionado"
          valorDetalle={
            props.lado ===
            "derecho"
              ? "Derecho"
              : "Izquierdo"
          }
          mensajeCuentaAtras="Mantente de pie y completamente visible. El análisis comenzará al terminar la cuenta atrás."
          totalRepeticiones={resumen.total}
          onEmpezar={empezarAnalisisSentadilla}
          onFinalizar={finalizarAnalisisSentadilla}
        >
          <div className="analysis-section-header">

            <div>

              <span className="analysis-section-label">
                Análisis en tiempo real
              </span>


              <h2>
                Feedback actual
              </h2>

            </div>


            <div className="analysis-repetition-counter" aria-live="polite" aria-atomic="true">

              <span>
                Repeticiones
              </span>


              <strong key={repeticiones}>
                {repeticiones}
              </strong>

            </div>

          </div>


          {/* ========================================
              MÉTRICAS
              ======================================== */}

          <div className="analysis-metrics-grid">

            <div className="analysis-metric">

              <span>
                Fase
              </span>


              <strong>
                {fase}
              </strong>

            </div>


            <div className="analysis-metric">

              <span>
                Ángulo de rodilla
              </span>


              <strong>
                {anguloRodilla}°
              </strong>

            </div>


            <div className="analysis-metric">

              <span>
                Inclinación del tronco
              </span>


              <strong>
                {inclinacionTronco !==
                null
                  ? inclinacionTronco +
                    "°"
                  : "--"}
              </strong>

            </div>

            <div className="analysis-metric">
              <span>Ángulo del pie (medición exploratoria)</span>
              <strong>
                {anguloPie !== null ? anguloPie + "°" : "--"}
              </strong>
              <p className="analysis-empty-message">
                {mensajePie}
              </p>
            </div>

          </div>


          {/* ========================================
              MOVIMIENTO
              ======================================== */}

          <div className="analysis-feedback-main">

            <span>
              Movimiento
            </span>


            <strong>
              {feedback}
            </strong>

          </div>


          {/* ========================================
              TÉCNICA
              ======================================== */}

          <div className="analysis-technique">

            <h3>
              Técnica
            </h3>


            <div className="analysis-technique-item">

              <div>

                <strong>
                  Pierna
                </strong>


                <p>
                  {mensaje}
                </p>

              </div>

            </div>


            <div className="analysis-technique-item">

              <div>

                <strong>
                  Tronco
                </strong>


                <p>
                  {feedbackTronco}
                </p>

              </div>


              <span>
                {inclinacionTronco !==
                null
                  ? inclinacionTronco +
                    "°"
                  : "--"}
              </span>

            </div>


            <div className="analysis-technique-item">

              <div>

                <strong>
                  Detección de tronco
                </strong>


                <p>
                  {mensajeTronco}
                </p>

              </div>

            </div>

          </div>

          

        
        </ControlSesion>


        {(estadoSesion ===
          "analizando" ||
          estadoSesion ===
          "finalizado") && (

          <ResultadoSesion
            finalizado={
              estadoSesion ===
              "finalizado"
            }
            total={resumen.total}
            correctas={resumen.correctas}
            porcentajeCorrectas={
              resumen.porcentajeCorrectas
            }
            metricas={[
              {
                etiqueta: "Profundidad insuficiente",
                valor: resumen.profundidadInsuficiente
              },
              {
                etiqueta: "Exceso de inclinación",
                valor: resumen.excesoInclinacionTronco
              },
              { etiqueta: "Talón levantado", valor: resumen.talonElevado },
              { etiqueta: "Evaluación parcial", valor: resumen.noEvaluadas }
            ]}
            errorPrincipal={resumen.total === 0 ? "Sin datos" : resumen.errorMasFrecuente}
            hayHistorial={
              historial.length > 0
            }
          >

            {historial.map(
              function (
                repeticion
              ) {
                return (
                  <div
                    key={repeticion.numero}
                    className="analysis-history-item"
                  >

                    <span className="analysis-history-number">
                      Intento {repeticion.numero}
                    </span>


                    <div>

                      <strong>
                        <ResultadoIntento texto={repeticion.resultado} />
                      </strong>
                      <DetalleIntento registro={repeticion} />


                      <p>
                        Rodilla mín.:{" "}
                        {Math.round(
                          repeticion.anguloMinimo
                        )}
                        °
                      </p>


                      <p>
                        Tronco máx.:{" "}
                        {repeticion.inclinacionTroncoMaxima !==
                        null
                          ? Math.round(
                              repeticion.inclinacionTroncoMaxima
                            ) + "°"
                          : "N/D"}
                      </p>

                    </div>

                  </div>
                );
              }
            )}

          </ResultadoSesion>

        )}

      </div>

    </div>
  );
}


// ==================================================
// PRESS DE HOMBRO
// ==================================================

interface PressHombroCameraPreviewProps {
  reinicioId: number;
}


// PRESS DE HOMBRO CON CÁMARA EN DIRECTO (vista frontal). Misma estructura, con los dos brazos.
function PressHombroCameraPreview(
  props:
    PressHombroCameraPreviewProps
) {
  // ==================================================
  // REFERENCIAS
  // ==================================================

  const videoRef =
    useRef<HTMLVideoElement | null>(
      null
    );


  const canvasRef =
    useRef<HTMLCanvasElement | null>(
      null
    );


  const poseLandmarkerRef =
    useRef<PoseLandmarker | null>(
      null
    );


  const animationFrameRef =
    useRef<number | null>(
      null
    );


  const estadoPressRef =
    useRef(
      crearEstadoPressHombro()
    );


  const verdeHastaRef =
    useRef<number>(
      0
    );



  // ==================================================
  // ESTADOS
  // ==================================================

  const [
    repeticiones,
    setRepeticiones
  ] =
    useState<number>(
      0
    );


  const [
    anguloIzquierdo,
    setAnguloIzquierdo
  ] =
    useState<number>(
      0
    );


  const [
    anguloDerecho,
    setAnguloDerecho
  ] =
    useState<number>(
      0
    );


  const [
    diferenciaAngular,
    setDiferenciaAngular
  ] =
    useState<number>(
      0
    );


  const [
    fase,
    setFase
  ] =
    useState<FasePressHombro>(
      "esperando"
    );


  const [
    feedbackMovimiento,
    setFeedbackMovimiento
  ] =
    useState<string>(
      "Coloca ambos brazos en posición baja"
    );


  const [
    feedbackSimetria,
    setFeedbackSimetria
  ] =
    useState<string>(
      "Esperando detección"
    );


  const [
    mensaje,
    setMensaje
  ] =
    useState<string>(
      "Colócate de frente y muestra los dos brazos"
    );


  const [
    historial,
    setHistorial
  ] =
    useState<
      ResultadoRepeticionPress[]
    >(
      []
    );


  const [
    errorSistema,
    setErrorSistema
  ] =
    useState<string | null>(
      null
    );


  // Control compartido del flujo de la sesión.
  const {
    estadoSesion,
    estadoSesionRef,
    cuentaAtras,
    empezarAnalisis,
    finalizarAnalisis,
    prepararReinicioSesion,
    reiniciarSesion
  } =
    useControlSesion();


  // ==================================================
  // RESUMEN
  // ==================================================

  const resumen =
    calcularResumenSesionPress(
      historial
    );


  // ==================================================
  // REINICIAR SESIÓN
  // ==================================================

  useEffect(
    function () {
      // Reiniciamos primero
      // el estado interno del press.
      estadoPressRef.current =
        crearEstadoPressHombro();


      verdeHastaRef.current =
        0;


      // Bloqueamos inmediatamente el análisis
      // y cancelamos una posible cuenta atrás.
      prepararReinicioSesion();


      // Posponemos los setState()
      // para evitar el aviso
      // react-hooks/set-state-in-effect.
      const temporizadorReinicio =
        window.setTimeout(
          function () {
            setRepeticiones(
              0
            );


            setAnguloIzquierdo(
              0
            );


            setAnguloDerecho(
              0
            );


            setDiferenciaAngular(
              0
            );


            setFase(
              "esperando"
            );


            setFeedbackMovimiento(
              "Coloca ambos brazos en posición baja"
            );


            setFeedbackSimetria(
              "Esperando detección"
            );


            setMensaje(
              "Colócate de frente y muestra los dos brazos"
            );


            setHistorial(
              []
            );


            // La máquina vuelve al estado inicial
            // sin reiniciar ni apagar la webcam.
            reiniciarSesion();
          },
          0
        );


      return function cancelarReinicioPendiente() {
        window.clearTimeout(
          temporizadorReinicio
        );
      };

    },
    [
      prepararReinicioSesion,
      reiniciarSesion,
      props.reinicioId
    ]
  );


  // ==================================================
  // DIBUJAR BRAZO
  // ==================================================

  const dibujarBrazo =
    useCallback(
      function dibujarBrazoCallback(
    contexto:
      CanvasRenderingContext2D,
    hombro:
      PuntoPressHombro,
    codo:
      PuntoPressHombro,
    muneca:
      PuntoPressHombro,
    verde:
      boolean
  ) {
    dibujarConexion(
      contexto,
      hombro,
      codo,
      verde
    );


    dibujarConexion(
      contexto,
      codo,
      muneca,
      verde
    );


    dibujarLandmark(
      contexto,
      hombro,
      verde
    );


    dibujarLandmark(
      contexto,
      codo,
      verde
    );


    dibujarLandmark(
      contexto,
      muneca,
      verde
    );
      },
      []
    );


  // ==================================================
  // ANALIZAR FRAME
  // ==================================================

  // BUCLE DE ANÁLISIS DE UN FOTOGRAMA (se repite unas 30 veces por segundo):
  // 1) espera a que haya vídeo, canvas y detector  2) ajusta el canvas al tamaño del vídeo
  // 3) MediaPipe detecta los 33 puntos (detectForVideo)  4) se pasan a píxeles
  // 5) si la sesión está "analizando", el analizador del ejercicio actualiza el estado  6) se dibuja el esqueleto
  // 7) requestAnimationFrame programa el siguiente fotograma
  const analizarFrame =
    useCallback(
      function analizarFrameCallback(
    timestamp: number
  ) {
    if (
      !videoRef.current ||
      !canvasRef.current ||
      !poseLandmarkerRef.current
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    const video =
      videoRef.current;


    const canvas =
      canvasRef.current;


    // Si el vídeo aún no tiene imagen (readyState < 2), se espera al siguiente fotograma.
    if (
      video.readyState <
      2
    ) {
      animationFrameRef.current =
        requestAnimationFrame(
          analizarFrameCallback
        );


      return;
    }


    // El canvas toma el tamaño real del vídeo para que los píxeles del dibujo coincidan con la imagen.
    if (
      canvas.width !==
        video.videoWidth ||
      canvas.height !==
        video.videoHeight
    ) {
      canvas.width =
        video.videoWidth;


      canvas.height =
        video.videoHeight;
    }


    const contexto =
      canvas.getContext(
        "2d"
      );


    if (
      !contexto
    ) {
      return;
    }


    // Se borra el dibujo del fotograma anterior.
    contexto.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );


    try {
      const resultado =
        poseLandmarkerRef.current.detectForVideo(
          video,
          timestamp
        );
      // Si durante el análisis se pierde algún punto necesario, se interrumpe el intento en curso.
      const seguimiento = resultado.landmarks[0];
      if (estadoSesionRef.current === "analizando" && (!seguimiento || ![11, 13, 15, 12, 14, 16].every(indice => seguimiento[indice] && esLandmarkValido(seguimiento[indice])))) {
        interrumpirPress(estadoPressRef.current);
        setFeedbackMovimiento('Seguimiento perdido. Muestra ambos brazos y vuelve abajo.');
        setFase('esperando');
      }



      if (
        resultado.landmarks.length >
        0
      ) {
        const landmarks =
          resultado.landmarks[0];


        const hombroIzquierdoNormalizado =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .izquierdo
              .hombro
          ];


        const codoIzquierdoNormalizado =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .izquierdo
              .codo
          ];


        const munecaIzquierdaNormalizada =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .izquierdo
              .muneca
          ];


        const hombroDerechoNormalizado =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .derecho
              .hombro
          ];


        const codoDerechoNormalizado =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .derecho
              .codo
          ];


        const munecaDerechaNormalizada =
          landmarks[
            LANDMARKS_PRESS_HOMBRO
              .derecho
              .muneca
          ];


        if (
          hombroIzquierdoNormalizado &&
          codoIzquierdoNormalizado &&
          munecaIzquierdaNormalizada &&
          hombroDerechoNormalizado &&
          codoDerechoNormalizado &&
          munecaDerechaNormalizada
        ) {
          const brazoIzquierdoValido =
            esLandmarkValido(
              hombroIzquierdoNormalizado
            ) &&
            esLandmarkValido(
              codoIzquierdoNormalizado
            ) &&
            esLandmarkValido(
              munecaIzquierdaNormalizada
            );


          const brazoDerechoValido =
            esLandmarkValido(
              hombroDerechoNormalizado
            ) &&
            esLandmarkValido(
              codoDerechoNormalizado
            ) &&
            esLandmarkValido(
              munecaDerechaNormalizada
            );


          if (
            brazoIzquierdoValido &&
            brazoDerechoValido
          ) {
            // Puntos válidos: se pasan de coordenadas normalizadas (0-1) a píxeles del canvas.
            const hombroIzquierdo =
              convertirAPixeles(
                hombroIzquierdoNormalizado,
                canvas
              );


            const codoIzquierdo =
              convertirAPixeles(
                codoIzquierdoNormalizado,
                canvas
              );


            const munecaIzquierda =
              convertirAPixeles(
                munecaIzquierdaNormalizada,
                canvas
              );


            // Puntos válidos: se pasan de coordenadas normalizadas (0-1) a píxeles del canvas.
            const hombroDerecho =
              convertirAPixeles(
                hombroDerechoNormalizado,
                canvas
              );


            const codoDerecho =
              convertirAPixeles(
                codoDerechoNormalizado,
                canvas
              );


            const munecaDerecha =
              convertirAPixeles(
                munecaDerechaNormalizada,
                canvas
              );


            // Durante la preparación dibujamos
            // ambos brazos, pero la lógica del press
            // no modifica repeticiones ni historial.
            if (
              estadoSesionRef.current ===
              "analizando"
            ) {
              // El analizador del ejercicio procesa este fotograma: ángulo, fase, conteo y avisos.
              const analisis =
                analizarPressHombro(
                  estadoPressRef.current,

                  hombroIzquierdo,
                  codoIzquierdo,
                  munecaIzquierda,

                  hombroDerecho,
                  codoDerecho,
                  munecaDerecha
                );


              if (
                analisis.posicionBajaAlcanzada ||
                analisis.posicionAltaAlcanzada
              ) {
                verdeHastaRef.current =
                  timestamp +
                  300;
              }


              const mostrarVerde =
                timestamp <
                verdeHastaRef.current;


              setAnguloIzquierdo(
                Math.round(
                  analisis.anguloCodoIzquierdo
                )
              );


              setAnguloDerecho(
                Math.round(
                  analisis.anguloCodoDerecho
                )
              );


              setDiferenciaAngular(
                Math.round(
                  analisis.diferenciaAngular
                )
              );


              setFase(
                analisis.fase
              );


              setFeedbackMovimiento(
                analisis.feedbackMovimiento
              );


              setFeedbackSimetria(
                [analisis.feedbackSimetria, analisis.feedbackExtension].join(' · ')
              );


              setMensaje(
                "Ambos brazos detectados correctamente"
              );


              // Si se ha cerrado un intento, se añade al historial que se ve en pantalla.
              if (
                analisis.intentoFinalizado
              ) {
                setRepeticiones(
                  analisis.repeticiones
                );


                setHistorial(
                  [
                    ...analisis.historial
                  ]
                );
              }


              dibujarBrazo(
                contexto,
                hombroIzquierdo,
                codoIzquierdo,
                munecaIzquierda,
                mostrarVerde
              );


              dibujarBrazo(
                contexto,
                hombroDerecho,
                codoDerecho,
                munecaDerecha,
                mostrarVerde
              );

            } else {
              dibujarBrazo(
                contexto,
                hombroIzquierdo,
                codoIzquierdo,
                munecaIzquierda,
                false
              );


              dibujarBrazo(
                contexto,
                hombroDerecho,
                codoDerecho,
                munecaDerecha,
                false
              );
            }

          } else if (
            estadoSesionRef.current ===
            "analizando"
          ) {
            setMensaje(
              "Asegúrate de que se vean completamente los dos brazos"
            );
          }
        }
      }

    // Si MediaPipe falla en un fotograma, se registra en consola y el bucle continúa.
    } catch (error) {
      console.error(
        "Error analizando press:",
        error
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrameCallback
      );
      },
      [
        dibujarBrazo,
        estadoSesionRef
      ]
    );



  // Arranca el bucle de análisis (cancela antes uno anterior si existía).
  const iniciarAnalisis =
    useCallback(
      function iniciarAnalisisCallback() {
    if (
      !poseLandmarkerRef.current
    ) {
      return;
    }


    if (
      animationFrameRef.current !==
      null
    ) {
      cancelAnimationFrame(
        animationFrameRef.current
      );
    }


    animationFrameRef.current =
      requestAnimationFrame(
        analizarFrame
      );
      },
      [
        analizarFrame
      ]
    );



  // Cuando el <video> de la webcam ya tiene imagen, se arranca el análisis.
  function videoPreparado() {
    iniciarAnalisis();
  }


  // ==================================================
  // PREPARACIÓN DEL PRESS DE HOMBRO
  // ==================================================

  function empezarAnalisisPress() {
    empezarAnalisis(
      function prepararPressParaAnalisis() {
        // El press comienza desde un estado
        // interno completamente limpio.
        estadoPressRef.current =
          crearEstadoPressHombro();


        verdeHastaRef.current =
          0;
      }
    );
  }


  // ==================================================
  // FINALIZAR ANÁLISIS DEL PRESS DE HOMBRO
  // ==================================================

  function finalizarAnalisisPress() {
    finalizarAnalisis(
      function limpiarPressAlFinalizar() {
        // Eliminamos cualquier feedback verde
        // que pudiera seguir activo.
        verdeHastaRef.current =
          0;
      }
    );
  }


  // ==================================================
  // CÁMARA Y MEDIAPIPE
  // ==================================================

  // Reutilizamos el hook común para gestionar
  // permisos, stream, MediaPipe y limpieza.
  //
  // El Press conserva únicamente su análisis
  // bilateral y la lógica de simetría.
  useCamaraPose({
    videoRef,
    poseLandmarkerRef,
    animationFrameRef,
    iniciarAnalisis,
    setErrorSistema,
    nombreEjercicio: "press de hombro"
  });


  if (
    errorSistema !==
    null
  ) {
    return (
      <MensajeErrorSistema
        mensaje={
          errorSistema
        }
      />
    );
  }


  // ==================================================
  // INTERFAZ PRESS
  // ==================================================

  return (
    <div className="vision-fit-layout">

      <div className="vision-fit-camera-column">

        <div className="camera-container">

          <video
            ref={
              videoRef
            }

            autoPlay

            playsInline

            onLoadedData={
              videoPreparado
            }

            className="camera-video"
          />


          <canvas
            ref={
              canvasRef
            }

            className="camera-canvas"
          />

        </div>

      </div>


      <div className="vision-fit-data-column">

        <ControlSesion
          estadoSesion={estadoSesion}
          cuentaAtras={cuentaAtras}
          etiquetaPreparacion="Antes de empezar"
          tituloPreparacion="Preparación"
          introduccion="Colócate correctamente antes de iniciar el análisis del press de hombro."
          instrucciones={[
            "Colócate de frente a la cámara.",
            "Mantén completamente visibles los dos hombros, codos y muñecas.",
            "Encuadra desde el pecho hacia arriba, sentado o de pie, dejando espacio para las muñecas por encima de la cabeza.",
            "Empieza con ambos brazos en la posición baja del press."
          ]}
          etiquetaDetalle="Análisis"
          valorDetalle="Bilateral"
          mensajeCuentaAtras="Mantén ambos brazos en posición baja. El análisis comenzará al terminar la cuenta atrás."
          totalRepeticiones={resumen.total}
          onEmpezar={empezarAnalisisPress}
          onFinalizar={finalizarAnalisisPress}
        >
          <div className="analysis-section-header">

            <div>

              <span className="analysis-section-label">
                Análisis en tiempo real
              </span>


              <h2>
                Feedback actual
              </h2>

            </div>


            <div className="analysis-repetition-counter" aria-live="polite" aria-atomic="true">

              <span>
                Repeticiones
              </span>


              <strong key={repeticiones}>
                {repeticiones}
              </strong>

            </div>

          </div>


          {/* ========================================
              MÉTRICAS
              ======================================== */}

          <div className="analysis-metrics-grid">

            <div className="analysis-metric">

              <span>
                Fase
              </span>


              <strong>
                {fase}
              </strong>

            </div>


            <div className="analysis-metric">

              <span>
                Ángulo izquierdo
              </span>


              <strong>
                {anguloIzquierdo}°
              </strong>

            </div>


            <div className="analysis-metric">

              <span>
                Ángulo derecho
              </span>


              <strong>
                {anguloDerecho}°
              </strong>

            </div>


            <div className="analysis-metric">

              <span>
                Diferencia
              </span>


              <strong>
                {diferenciaAngular}°
              </strong>

            </div>

          </div>


          {/* ========================================
              MOVIMIENTO
              ======================================== */}

          <div className="analysis-feedback-main">

            <span>
              Movimiento
            </span>


            <strong>
              {feedbackMovimiento}
            </strong>

          </div>


          {/* ========================================
              TÉCNICA
              ======================================== */}

          <div className="analysis-technique">

            <h3>
              Técnica
            </h3>


            <div className="analysis-technique-item">

              <div>

                <strong>
                  Simetría
                </strong>


                <p>
                  {feedbackSimetria}
                </p>

              </div>


              <span>
                {diferenciaAngular}°
              </span>

            </div>


            <div className="analysis-technique-item">

              <div>

                <strong>
                  Detección
                </strong>


                <p>
                  {mensaje}
                </p>

              </div>

            </div>

          </div>

          

        
        </ControlSesion>


        {(estadoSesion ===
          "analizando" ||
          estadoSesion ===
          "finalizado") && (

          <ResultadoSesion
            finalizado={
              estadoSesion ===
              "finalizado"
            }
            total={resumen.total}
            correctas={resumen.correctas}
            porcentajeCorrectas={
              resumen.porcentajeCorrectas
            }
            metricas={[
              {
                etiqueta: "Descompensadas",
                valor: resumen.descompensadas
              },
              { etiqueta: "Extensión incompleta", valor: resumen.extensionIncompleta },
              { etiqueta: "Recorridos completos", valor: resumen.completas },
              { etiqueta: "Intentos incompletos", valor: resumen.incompletas },
            ]}
            errorPrincipal={resumen.total === 0 ? "Sin datos" : resumen.errorMasFrecuente}
            hayHistorial={
              historial.length > 0
            }
          >

            {historial.map(
              function (
                repeticion
              ) {
                return (
                  <div
                    key={repeticion.numero}
                    className="analysis-history-item"
                  >

                    <span className="analysis-history-number">
                      Intento {repeticion.numero}
                    </span>


                    <div>

                      <strong>
                        <ResultadoIntento texto={repeticion.resultado} />
                      </strong>
                      <DetalleIntento registro={repeticion} />


                      <p>
                        Diferencia media:{" "}
                        {Math.round(
                          repeticion.diferenciaMedia
                        )}
                        °
                      </p>


                      <p>
                        Diferencia máxima:{" "}
                        {Math.round(
                          repeticion.diferenciaMaxima
                        )}
                        °
                      </p>


                      <p>
                        Descompensado:{" "}
                        {Math.round(
                          repeticion.porcentajeDescompensado
                        )}
                        %
                      </p>

                    </div>

                  </div>
                );
              }
            )}

          </ResultadoSesion>

        )}

      </div>

    </div>
  );
}


// ==================================================
// COMPONENTE GENÉRICO
// ==================================================

interface CameraPreviewProps {
  ejercicio: EjercicioId;

  lado?: Lado;

  reinicioId: number;
}


// COMPONENTE QUE EXPORTA EL ARCHIVO: según el ejercicio elegido en App, monta el de curl, sentadilla o press.
function CameraPreview(
  props: CameraPreviewProps
) {
  const lado =
    props.lado ??
    "derecho";

  // ------------------------------------------------
  // EJERCICIOS NUEVOS (flexiones, zancada, elevaciones, sentadilla frontal)
  // ------------------------------------------------
  // Si el ejercicio tiene adaptador, se usa la pantalla genérica.
  // Curl, sentadilla y press no tienen adaptador y siguen por su camino de siempre.
  const adaptador =
    ADAPTADORES[props.ejercicio];

  if (adaptador) {
    return (
      <EjercicioNuevoCameraPreview
        adaptador={adaptador}
        lado={lado}
        reinicioId={props.reinicioId}
      />
    );
  }


  // ------------------------------------------------
  // CURL
  // ------------------------------------------------

  if (
    props.ejercicio ===
    "curl"
  ) {
    return (
      <CurlCameraPreview
        lado={
          lado
        }

        reinicioId={
          props.reinicioId
        }
      />
    );
  }


  // ------------------------------------------------
  // SENTADILLA
  // ------------------------------------------------

  if (
    props.ejercicio ===
    "sentadilla"
  ) {
    return (
      <SentadillaCameraPreview
        lado={
          lado
        }

        reinicioId={
          props.reinicioId
        }
      />
    );
  }


  // ------------------------------------------------
  // PRESS DE HOMBRO
  // ------------------------------------------------

  return (
    <PressHombroCameraPreview
      reinicioId={
        props.reinicioId
      }
    />
  );
}


export default CameraPreview;