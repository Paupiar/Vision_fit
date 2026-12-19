// PANTALLA DE CÁMARA EN DIRECTO PARA LOS EJERCICIOS NUEVOS (flexiones, zancada, elevaciones laterales y
// sentadilla frontal). Es la misma estructura que PressHombroCameraPreview de CameraPreview.tsx:
// referencias (vídeo, canvas, detector, sesión del ejercicio), estados de la interfaz, control de sesión
// (cuenta atrás), bucle analizarFrame y useCamaraPose para abrir la webcam y cargar MediaPipe.
// La única diferencia es que lo propio de cada ejercicio (puntos, analizador, textos) llega en un adaptador.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Lado } from '../ejercicios/landmarks';
import { useControlSesion } from '../sesion/useControlSesion';
import { useCamaraPose } from '../mediapipe/useCamaraPose';
import ControlSesion from './ControlSesion';
import ResultadoSesion from './ResultadoSesion';
import DetalleIntento from './DetalleIntento';
import ResultadoIntento from './ResultadoIntento';
import { dibujarEsqueleto, extraerPuntos } from './adaptadoresEjercicios';
import type { AdaptadorEjercicio, AvisoVisible, IntentoVisible, MetricaVisible, ResumenVisible } from './adaptadoresEjercicios';

interface Props { adaptador: AdaptadorEjercicio; lado: Lado; reinicioId: number }

// Resumen vacío para el primer render (antes de analizar nada).
const RESUMEN_VACIO: ResumenVisible = { total: 0, correctas: 0, porcentajeCorrectas: 0, metricas: [], errorMasFrecuente: 'Sin datos' };

export default function EjercicioNuevoCameraPreview({ adaptador, lado, reinicioId }: Props) {
  // ==================================================
  // REFERENCIAS
  // ==================================================
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  // Sesión del ejercicio (estado del analizador). Se crea vacía y se rellena al montar o reiniciar.
  const sesionRef = useRef<ReturnType<AdaptadorEjercicio['crearSesion']> | null>(null);
  // Instante hasta el que el esqueleto se pinta en verde (300 ms tras un cambio de fase o un intento cerrado).
  const verdeHastaRef = useRef<number>(0);

  // ==================================================
  // ESTADOS VISIBLES
  // ==================================================
  const [repeticiones, setRepeticiones] = useState(0);
  const [metricas, setMetricas] = useState<MetricaVisible[]>([]);
  const [feedbackMovimiento, setFeedbackMovimiento] = useState('Pulsa empezar cuando estés colocado');
  const [avisos, setAvisos] = useState<AvisoVisible[]>([]);
  const [mensaje, setMensaje] = useState(adaptador.mensajeInicial);
  const [historial, setHistorial] = useState<IntentoVisible[]>([]);
  const [resumen, setResumen] = useState<ResumenVisible>(RESUMEN_VACIO);
  const [errorSistema, setErrorSistema] = useState<string | null>(null);

  // Control compartido del flujo de la sesión (preparación, cuenta atrás, analizando, finalizado).
  const { estadoSesion, estadoSesionRef, cuentaAtras, empezarAnalisis, finalizarAnalisis,
    prepararReinicioSesion, reiniciarSesion } = useControlSesion();

  // ==================================================
  // REINICIAR SESIÓN (al montar y cada vez que cambia reinicioId)
  // ==================================================
  useEffect(function () {
    sesionRef.current = adaptador.crearSesion();
    verdeHastaRef.current = 0;
    // Bloquea el análisis y cancela una posible cuenta atrás.
    prepararReinicioSesion();
    // Los setState se posponen para evitar el aviso react-hooks/set-state-in-effect (igual que el press).
    const temporizador = window.setTimeout(function () {
      setRepeticiones(0); setMetricas([]); setAvisos([]); setHistorial([]); setResumen(RESUMEN_VACIO);
      setFeedbackMovimiento('Pulsa empezar cuando estés colocado'); setMensaje(adaptador.mensajeInicial);
      // La máquina vuelve al estado inicial sin apagar la webcam.
      reiniciarSesion();
    }, 0);
    return function () { window.clearTimeout(temporizador); };
  }, [adaptador, prepararReinicioSesion, reiniciarSesion, reinicioId]);

  // ==================================================
  // ANALIZAR FRAME
  // ==================================================
  // BUCLE DE ANÁLISIS DE UN FOTOGRAMA: espera vídeo/canvas/detector, ajusta el canvas, MediaPipe detecta los
  // 33 puntos, se pasan a píxeles, si la sesión está "analizando" el analizador actualiza el estado, se dibuja
  // el esqueleto y requestAnimationFrame programa el siguiente fotograma.
  const analizarFrame = useCallback(function analizarFrameCallback(timestamp: number) {
    const video = videoRef.current, canvas = canvasRef.current, detector = poseLandmarkerRef.current;
    if (!video || !canvas || !detector || video.readyState < 2) {
      animationFrameRef.current = requestAnimationFrame(analizarFrameCallback);
      return;
    }
    // El canvas toma el tamaño real del vídeo para que el dibujo coincida con la imagen.
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    }
    const contexto = canvas.getContext('2d');
    if (!contexto) return;
    contexto.clearRect(0, 0, canvas.width, canvas.height);
    try {
      const resultado = detector.detectForVideo(video, timestamp);
      const { puntos, faltaObligatorio } = extraerPuntos(resultado.landmarks[0], adaptador, lado, canvas);
      const analizando = estadoSesionRef.current === 'analizando';
      const sesion = sesionRef.current;
      if (analizando && sesion && faltaObligatorio) {
        // Se ha perdido un punto imprescindible: se descarta el intento en curso.
        sesion.interrumpir();
        setFeedbackMovimiento(adaptador.mensajePerdida);
        setMensaje('Faltan puntos necesarios: revisa el encuadre');
      } else if (analizando && sesion) {
        // El analizador del ejercicio procesa este fotograma: ángulos, fase, conteo y avisos.
        const analisis = sesion.analizar(puntos);
        if (analisis.destacar) verdeHastaRef.current = timestamp + 300;
        setMetricas(analisis.metricas); setFeedbackMovimiento(analisis.feedbackMovimiento);
        setAvisos(analisis.avisos); setMensaje('Puntos detectados correctamente');
        // Si se ha cerrado un intento, se actualizan contador, historial y resumen.
        if (analisis.intentoFinalizado) {
          setRepeticiones(analisis.repeticiones); setHistorial(sesion.historial()); setResumen(sesion.resumen());
        }
      }
      dibujarEsqueleto(contexto, adaptador, puntos, analizando && timestamp < verdeHastaRef.current);
    } catch (error) {
      // Si MediaPipe falla en un fotograma, se registra en consola y el bucle continúa.
      console.error(`Error analizando ${adaptador.nombre}:`, error);
    }
    animationFrameRef.current = requestAnimationFrame(analizarFrameCallback);
  }, [adaptador, lado, estadoSesionRef]);

  // Arranca el bucle de análisis (cancela antes uno anterior si existía).
  const iniciarAnalisis = useCallback(function () {
    if (!poseLandmarkerRef.current) return;
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = requestAnimationFrame(analizarFrame);
  }, [analizarFrame]);

  // Empezar: la sesión del ejercicio arranca completamente limpia.
  function empezar() {
    empezarAnalisis(function () { sesionRef.current = adaptador.crearSesion(); verdeHastaRef.current = 0; });
  }
  // Finalizar: se quita cualquier resaltado verde pendiente.
  function finalizar() {
    finalizarAnalisis(function () { verdeHastaRef.current = 0; });
  }

  // Cámara y MediaPipe: el hook común gestiona permisos, stream, detector y limpieza.
  useCamaraPose({ videoRef, poseLandmarkerRef, animationFrameRef, iniciarAnalisis, setErrorSistema,
    nombreEjercicio: adaptador.nombre });

  // Pantalla de error si no se puede abrir la cámara o cargar MediaPipe (misma que la de CameraPreview).
  if (errorSistema !== null) {
    return <div className="system-error-screen" role="alert">
      <div className="system-error-content">
        <div className="system-error-icon" aria-hidden="true">⚠</div>
        <h1>No se puede iniciar el análisis</h1>
        <p>{errorSistema}</p>
      </div>
    </div>;
  }

  // ==================================================
  // INTERFAZ
  // ==================================================
  return <div className="vision-fit-layout">
    <div className="vision-fit-camera-column">
      <div className="camera-container">
        <video ref={videoRef} autoPlay playsInline muted onLoadedData={iniciarAnalisis} className="camera-video"
          aria-label={`Imagen de la cámara para analizar ${adaptador.nombre}`} />
        <canvas ref={canvasRef} className="camera-canvas" aria-hidden="true" />
      </div>
    </div>
    <div className="vision-fit-data-column">
      <ControlSesion estadoSesion={estadoSesion} cuentaAtras={cuentaAtras}
        etiquetaPreparacion="Antes de empezar" tituloPreparacion="Preparación"
        introduccion={adaptador.introduccion} instrucciones={adaptador.instrucciones}
        etiquetaDetalle="Análisis" valorDetalle={adaptador.valorDetalle(lado)}
        mensajeCuentaAtras={adaptador.mensajeCuentaAtras} totalRepeticiones={resumen.total}
        onEmpezar={empezar} onFinalizar={finalizar}>
        <PanelEnDirecto etiqueta="Análisis en tiempo real" repeticiones={repeticiones} metricas={metricas}
          feedbackMovimiento={feedbackMovimiento} avisos={avisos} mensaje={mensaje} />
      </ControlSesion>
      {(estadoSesion === 'analizando' || estadoSesion === 'finalizado') &&
        <HistorialYResumen finalizado={estadoSesion === 'finalizado'} resumen={resumen} historial={historial} />}
    </div>
  </div>;
}

// ==================================================
// BLOQUES DE INTERFAZ COMPARTIDOS POR CÁMARA Y VÍDEO
// ==================================================
// Panel "Feedback actual": contador, métricas del fotograma, mensaje de movimiento y avisos técnicos.
// Accesibilidad: solo el contador es una región "viva" (aria-live), porque cambia una vez por repetición.
// El mensaje de movimiento NO lo es: puede cambiar hasta 30 veces por segundo y el lector no pararía de hablar.
export function PanelEnDirecto(props: { etiqueta: string; repeticiones: number; metricas: MetricaVisible[];
  feedbackMovimiento: string; avisos: AvisoVisible[]; mensaje: string }) {
  return <>
    <div className="analysis-section-header">
      <div>
        <span className="analysis-section-label">{props.etiqueta}</span>
        <h2>Feedback actual</h2>
      </div>
      <div className="analysis-repetition-counter" aria-live="polite" aria-atomic="true">
        <span>Repeticiones</span>
        <strong key={props.repeticiones}>{props.repeticiones}</strong>
      </div>
    </div>
    <div className="analysis-metrics-grid">
      {props.metricas.map(m => <div key={m.etiqueta} className="analysis-metric">
        <span>{m.etiqueta}</span><strong>{m.valor}</strong>
      </div>)}
    </div>
    <div className="analysis-feedback-main">
      <span>Movimiento</span>
      <strong>{props.feedbackMovimiento}</strong>
    </div>
    <div className="analysis-technique">
      <h3>Técnica</h3>
      {props.avisos.map(a => <div key={a.etiqueta} className="analysis-technique-item">
        <div><strong>{a.etiqueta}</strong><p>{a.texto}</p></div>
      </div>)}
      <div className="analysis-technique-item">
        <div><strong>Detección</strong><p>{props.mensaje}</p></div>
      </div>
    </div>
  </>;
}
// Resumen de la sesión e historial de intentos, con el detalle común (DetalleIntento) y las medidas de cada uno.
export function HistorialYResumen(props: { finalizado: boolean; resumen: ResumenVisible; historial: IntentoVisible[] }) {
  const { resumen } = props;
  return <ResultadoSesion finalizado={props.finalizado} total={resumen.total} correctas={resumen.correctas}
    porcentajeCorrectas={resumen.porcentajeCorrectas} metricas={resumen.metricas}
    errorPrincipal={resumen.total === 0 ? 'Sin datos' : resumen.errorMasFrecuente}
    hayHistorial={props.historial.length > 0}>
    {props.historial.map(intento => <div key={intento.numero} className="analysis-history-item">
      <span className="analysis-history-number">Intento {intento.numero}</span>
      <div>
        <strong><ResultadoIntento texto={intento.resultado} /></strong>
        <DetalleIntento registro={intento.registro} />
        {intento.detalles.map(linea => <p key={linea}>{linea}</p>)}
      </div>
    </div>)}
  </ResultadoSesion>;
}
