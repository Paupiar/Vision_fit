// PANTALLA DE VÍDEO GRABADO PARA LOS EJERCICIOS NUEVOS (flexiones, zancada, elevaciones laterales y
// sentadilla frontal). Misma estructura que PressHombroVideoPreviewIntegrado de VideoPreview.tsx: el análisis
// arranca al reproducir, se para al pausar, un salto en la barra reinicia la sesión (rompe la continuidad de la
// repetición) y al terminar el vídeo queda el resumen. Lo propio de cada ejercicio llega en un adaptador.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Lado } from '../ejercicios/landmarks';
import { crearPoseLandmarker } from '../mediapipe/pose';
import useMetricasRendimiento from './useMetricasRendimiento';
import { dibujarEsqueleto, extraerPuntos } from './adaptadoresEjercicios';
import type { AdaptadorEjercicio, AvisoVisible, IntentoVisible, MetricaVisible, ResumenVisible, SesionEjercicio } from './adaptadoresEjercicios';
import { HistorialYResumen, PanelEnDirecto } from './EjercicioNuevoCameraPreview';

interface Props {
  adaptador: AdaptadorEjercicio; lado: Lado; urlVideo: string; nombreVideo: string; visible: boolean;
  mostrarMetricasRendimiento: boolean;
}
const RESUMEN_VACIO: ResumenVisible = { total: 0, correctas: 0, porcentajeCorrectas: 0, metricas: [], errorMasFrecuente: 'Sin datos' };

export default function EjercicioNuevoVideoPreview(props: Props) {
  const { adaptador, lado } = props;
  // ==================================================
  // REFERENCIAS
  // ==================================================
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  // Sesión del ejercicio; se crea perezosamente al empezar a reproducir.
  const sesionRef = useRef<SesionEjercicio | null>(null);
  const verdeHastaRef = useRef<number>(0);
  // Cuando el vídeo termina, la siguiente reproducción empieza una sesión nueva.
  const reiniciarAlReproducirRef = useRef<boolean>(false);
  // Métricas de rendimiento (FPS y latencia), propias de esta pantalla.
  const { fpsAnalisis, latenciaMedia, framesAnalizados, registrarInferencia, publicarMetricas,
    cerrarVentanaFps, reiniciarMetricas } = useMetricasRendimiento();

  // ==================================================
  // ESTADOS VISIBLES
  // ==================================================
  const [repeticiones, setRepeticiones] = useState(0);
  const [metricas, setMetricas] = useState<MetricaVisible[]>([]);
  const [feedbackMovimiento, setFeedbackMovimiento] = useState('Pulsa reproducir para comenzar el análisis');
  const [avisos, setAvisos] = useState<AvisoVisible[]>([]);
  const [mensaje, setMensaje] = useState('Esperando reproducción');
  const [historial, setHistorial] = useState<IntentoVisible[]>([]);
  const [resumen, setResumen] = useState<ResumenVisible>(RESUMEN_VACIO);
  const [analisisFinalizado, setAnalisisFinalizado] = useState(false);

  // Para el bucle sin borrar el estado (una pausa no debe bajar artificialmente los FPS de la siguiente ventana).
  const detenerAnalisisVideo = useCallback(function () {
    if (animationFrameRef.current !== null) { cancelAnimationFrame(animationFrameRef.current); animationFrameRef.current = null; }
    cerrarVentanaFps();
  }, [cerrarVentanaFps]);

  // Sesión nueva: estado del ejercicio y datos visibles a cero.
  function reiniciarSesionVideo() {
    sesionRef.current = adaptador.crearSesion(); verdeHastaRef.current = 0;
    setRepeticiones(0); setMetricas([]); setAvisos([]); setHistorial([]); setResumen(RESUMEN_VACIO);
    setFeedbackMovimiento('Pulsa reproducir para comenzar el análisis'); setMensaje('Esperando reproducción');
    setAnalisisFinalizado(false); reiniciarMetricas();
  }

  // Si la pantalla deja de estar visible, se para también el vídeo.
  useEffect(function () {
    if (!props.visible) { detenerAnalisisVideo(); videoRef.current?.pause(); }
  }, [props.visible, detenerAnalisisVideo]);
  // Limpieza al desmontar (o al ocultar, porque entonces el nodo de vídeo desaparece).
  useEffect(function () {
    const video = videoRef.current;
    return function () { detenerAnalisisVideo(); video?.pause(); };
  }, [props.visible, detenerAnalisisVideo]);

  // MediaPipe se carga solo cuando hace falta y se reutiliza.
  async function prepararMediaPipe() {
    if (poseLandmarkerRef.current) return;
    poseLandmarkerRef.current = await crearPoseLandmarker();
  }

  // ==================================================
  // ANALIZAR FRAME DE VÍDEO
  // ==================================================
  function analizarFrameVideo(timestamp: number) {
    const video = videoRef.current, canvas = canvasRef.current, detector = poseLandmarkerRef.current;
    if (!props.visible || !video || !canvas || !detector) { detenerAnalisisVideo(); return; }
    // Pausado o terminado: se para el bucle.
    if (video.paused || video.ended) { detenerAnalisisVideo(); return; }
    if (video.readyState < 2) { animationFrameRef.current = requestAnimationFrame(analizarFrameVideo); return; }
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    }
    const contexto = canvas.getContext('2d');
    if (!contexto) return;
    contexto.clearRect(0, 0, canvas.width, canvas.height);
    try {
      // Solo se mide el tiempo de la inferencia de MediaPipe.
      const inicio = performance.now();
      const resultado = detector.detectForVideo(video, timestamp);
      registrarInferencia(inicio, performance.now());
      const { puntos, faltaObligatorio } = extraerPuntos(resultado.landmarks[0], adaptador, lado, canvas);
      sesionRef.current ??= adaptador.crearSesion();
      const sesion = sesionRef.current;
      if (faltaObligatorio) {
        // Punto imprescindible perdido: se descarta el intento en curso.
        sesion.interrumpir();
        setFeedbackMovimiento(adaptador.mensajePerdida); setMensaje('Faltan puntos necesarios en este fotograma');
      } else {
        const analisis = sesion.analizar(puntos);
        if (analisis.destacar) verdeHastaRef.current = timestamp + 300;
        setMetricas(analisis.metricas); setFeedbackMovimiento(analisis.feedbackMovimiento);
        setAvisos(analisis.avisos); setMensaje('Puntos detectados correctamente');
        if (analisis.intentoFinalizado) {
          setRepeticiones(analisis.repeticiones); setHistorial(sesion.historial()); setResumen(sesion.resumen());
        }
      }
      dibujarEsqueleto(contexto, adaptador, puntos, timestamp < verdeHastaRef.current);
    } catch (error) {
      console.error(`Error analizando vídeo de ${adaptador.nombre}:`, error);
    }
    animationFrameRef.current = requestAnimationFrame(analizarFrameVideo);
  }

  // Al reproducir: si el vídeo ya terminó antes, sesión limpia; carga MediaPipe y arranca un único bucle.
  async function iniciarAnalisisVideo() {
    if (reiniciarAlReproducirRef.current) { reiniciarSesionVideo(); reiniciarAlReproducirRef.current = false; }
    await prepararMediaPipe();
    detenerAnalisisVideo();
    animationFrameRef.current = requestAnimationFrame(analizarFrameVideo);
    setMensaje('Analizando vídeo');
  }
  // Pausa: se para el bucle y se publican las métricas acumuladas.
  function pausarAnalisisVideo() { detenerAnalisisVideo(); publicarMetricas(); }
  // Salto en la barra: rompe la continuidad de la repetición, así que se reinicia la sesión desde ese punto.
  function manejarSeekVideo() {
    const video = videoRef.current;
    if (!video) return;
    detenerAnalisisVideo(); reiniciarSesionVideo(); reiniciarAlReproducirRef.current = false;
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    if (!video.paused && !video.ended) iniciarAnalisisVideo();
  }
  // Fin del vídeo: se para el análisis y se deja el resumen; la siguiente reproducción será una sesión nueva.
  function videoTerminado() {
    detenerAnalisisVideo(); publicarMetricas(); setAnalisisFinalizado(true);
    setMensaje('Análisis terminado'); reiniciarAlReproducirRef.current = true;
  }

  if (!props.visible) return null;

  // ==================================================
  // INTERFAZ
  // ==================================================
  return <div className="vision-fit-layout">
    <div className="vision-fit-camera-column">
      <p><strong>Vídeo:</strong> {props.nombreVideo}</p>
      {/* No se usa camera-container porque el vídeo grabado NO debe verse como espejo. */}
      <div style={{ position: 'relative', width: '100%', maxWidth: '640px' }}>
        <video ref={videoRef} src={props.urlVideo} controls controlsList="nofullscreen" playsInline
          aria-label={`Vídeo ${props.nombreVideo} para analizar ${adaptador.nombre}`}
          onPlaying={iniciarAnalisisVideo} onPause={pausarAnalisisVideo} onSeeking={detenerAnalisisVideo}
          onSeeked={manejarSeekVideo} onEnded={videoTerminado}
          style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '8px' }} />
        <canvas ref={canvasRef} aria-hidden="true"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
    </div>
    <div className="vision-fit-data-column">
      <section className="analysis-section analysis-current">
        <PanelEnDirecto etiqueta="Análisis de vídeo" repeticiones={repeticiones} metricas={metricas}
          feedbackMovimiento={feedbackMovimiento} avisos={avisos} mensaje={mensaje} />
      </section>
      {/* Panel temporal de rendimiento (solo si App lo activa). */}
      {props.mostrarMetricasRendimiento ? <section className="analysis-section">
        <div className="analysis-section-header"><div>
          <span className="analysis-section-label">Rendimiento</span><h2>Métricas técnicas</h2>
        </div></div>
        <div className="analysis-metrics-grid">
          <div className="analysis-metric"><span>FPS de análisis</span><strong>{fpsAnalisis.toFixed(1)}</strong></div>
          <div className="analysis-metric"><span>Latencia MediaPipe</span><strong>{latenciaMedia.toFixed(1)} ms</strong></div>
          <div className="analysis-metric"><span>Frames analizados</span><strong>{framesAnalizados}</strong></div>
        </div>
      </section> : null}
      <HistorialYResumen finalizado={analisisFinalizado} resumen={resumen} historial={historial} />
    </div>
  </div>;
}
