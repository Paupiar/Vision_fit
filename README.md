# Visión Fit

**Aplicación web que analiza ejercicios de fuerza con la cámara o con un vídeo, cuenta repeticiones y avisa de errores de técnica en tiempo real.**

Trabajo Fin de Grado del Grado en Tecnología Digital y Multimedia (ETSIT, Universitat Politècnica de València, 2026). Autor: Pau Pia Ricart.

**Demo:** [paupiar.github.io/Vision_fit](https://paupiar.github.io/Vision_fit/)


> La demo pide permiso para usar la cámara. Si prefieres no darlo, puedes analizar un vídeo grabado desde la propia aplicación.

---

## Qué hace

1. Eliges un ejercicio: **curl de bíceps**, **sentadilla** o **press de hombro**.
2. Usas la cámara en directo o cargas un vídeo.
3. La aplicación detecta la postura en el navegador con **MediaPipe Pose**, calcula los ángulos de las articulaciones y sigue cada repetición por fases.
4. Durante el ejercicio muestra avisos de técnica; al terminar, un resumen con el historial de cada intento.

### Errores que detecta

| Ejercicio | Errores |
|---|---|
| Curl de bíceps | Desplazamiento del codo · Balanceo del tronco · Rango incompleto |
| Sentadilla | Profundidad insuficiente · Inclinación excesiva del tronco |
| Press de hombro | Asimetría entre brazos · Extensión incompleta de codos · Codos demasiado abiertos (experimental, desactivado por defecto) |

Cada intento se registra por separado: si falta un punto del cuerpo o se pierde el seguimiento, el intento se marca como evaluación parcial en lugar de darse por correcto.

## Tecnologías

- **React 19** y **TypeScript**, con **Vite**
- **MediaPipe Tasks Vision** (Pose Landmarker), ejecutado íntegramente en el navegador: no se envían imágenes a ningún servidor
- **Node.js test runner** para los tests automáticos y **ESLint** para la calidad del código
- **GitHub Actions** para el despliegue automático en **GitHub Pages**

## Ejecutarlo en local

Requisitos: Node.js 20 o superior.

```bash
git clone https://github.com/Paupiar/Vision_fit.git
cd Vision_fit
npm install
npm run dev
```

Abre la dirección que muestra la terminal (normalmente `http://localhost:5173/Vision_fit/`). En Windows también puedes usar `INICIAR_VISION_FIT.cmd`.

### Comprobaciones

```bash
npm test           # 28 tests de la lógica de detección
npm run typecheck  # comprobación de tipos
npm run lint       # ESLint
npm run build      # compilación de producción
```

## Estructura

```
src/
├── components/   Cámara, vídeo, controles de sesión y resultados
├── ejercicios/   Lógica de cada ejercicio y umbrales (parametros.ts)
├── mediapipe/    Carga del modelo, filtrado de puntos y dibujo del esqueleto
└── sesion/       Estado de la sesión y control del análisis
tests/            Tests de detección con poses sintéticas
docs/             Guía de pruebas con cámara e informe técnico
```

## Despliegue

Cada push a `main` ejecuta el flujo de [GitHub Actions](.github/workflows/deploy.yml), que compila la aplicación y la publica en GitHub Pages.

## Limitaciones

- Los umbrales de cada error (`src/ejercicios/parametros.ts`) son provisionales: los tests comprueban la lógica con poses sintéticas, pero falta validarlos con más personas y grabaciones reales.
- La detección depende del encuadre, la luz y el ángulo de la cámara. Consulta la [guía de pruebas con cámara](docs/GUIA_PRUEBAS_CAMARA.md).
- La aplicación no sustituye el criterio de un entrenador o fisioterapeuta.

## Más información

- [Guía de pruebas con cámara](docs/GUIA_PRUEBAS_CAMARA.md)
- [Informe técnico de la detección de errores](docs/INFORME_SESION_2026-11-06.md)
