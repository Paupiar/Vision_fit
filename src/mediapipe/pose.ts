// CREACIÓN DEL DETECTOR DE POSES (MediaPipe Pose Landmarker). Es el que usa la app:
// lo llaman useCamaraPose.ts (cámara) y VideoPreview.tsx (vídeo). Solo se crea una vez y se reutiliza en cada fotograma.
// Importamos las herramientas necesarias de MediaPipe
// para cargar y ejecutar el detector de poses.
import {
  FilesetResolver,
  PoseLandmarker
} from "@mediapipe/tasks-vision";

// Exportamos la función para poder utilizarla
// desde CameraPreview.tsx.
export async function crearPoseLandmarker(): Promise<PoseLandmarker> {
  // Se descargan los archivos WebAssembly (WASM) desde jsDelivr: así MediaPipe se ejecuta dentro del navegador.
  // (Por eso la primera carga necesita conexión; después el análisis es local y no se sube nada.)
  // Cargamos los archivos WASM necesarios para MediaPipe.
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );

  // Creamos el detector de poses.
  const poseLandmarker = await PoseLandmarker.createFromOptions(
    vision,
    {
      // Configuración del modelo.
      baseOptions: {
        // Modelo "lite" (float16, versión 1): el más ligero, para que vaya fluido en un portátil o un móvil normal.
        // Modelo Pose Landmarker Lite.
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
      },

      // VIDEO: MediaPipe aprovecha el fotograma anterior para seguir a la persona (más rápido que analizar cada imagen desde cero).
      // Analizaremos vídeo continuo de la webcam.
      runningMode: "VIDEO",

      // Solo queremos detectar una persona.
      numPoses: 1,

      // Umbrales de MediaPipe (0 a 1), aquí con el valor por defecto 0,5:
      // - detección: seguridad mínima para dar por encontrada a una persona
      // - presencia: si baja de 0,5, da por perdida a la persona y vuelve a buscarla
      // - seguimiento: si baja de 0,5, deja de seguir desde el fotograma anterior y vuelve a detectar
      // (Aparte, cada punto se filtra con mi umbral de visibilidad 0,7 en parametros.ts.)
      // Niveles mínimos de confianza.
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    }
  );

  // Devolvemos el detector configurado.
  return poseLandmarker;
}