// PICTOGRAMAS SVG DE VISIÓN FIT: figura de palitos en la postura clave de cada ejercicio e iconos de interfaz.
// Un solo estilo para todo: viewBox 48×48, trazo de 2,5 px con currentColor, extremos redondeados, cabeza como
// círculo y articulaciones como puntos (recuerda al esqueleto que dibuja la app sobre el vídeo).
// Son decorativos: llevan aria-hidden y el texto accesible es siempre el nombre que los acompaña.
import type { EjercicioId } from '../ejercicios/tipos';
import { ICONOS_INTERFAZ, PRESENTACION_EJERCICIOS } from './presentacionEjercicios';
import type { Figura, IconoInterfaz, PuntoFigura } from './presentacionEjercicios';

// Convierte una lista de puntos en el atributo "points" de una polilínea.
const puntos = (lista: PuntoFigura[]) => lista.map(p => p.join(',')).join(' ');

// Dibuja una figura. `reflejar` la gira en horizontal (lado izquierdo).
function DibujoFigura({ figura, reflejar }: { figura: Figura; reflejar: boolean }) {
  return <g transform={reflejar ? 'translate(48 0) scale(-1 1)' : undefined}>
    {/* Material (barra, banco, suelo): mismo trazo, más tenue para que mande la figura. */}
    {figura.material?.map((linea, i) => <polyline key={'m' + i} points={puntos(linea)} opacity={0.5} />)}
    {figura.discos?.map(([x, y, r], i) => <circle key={'d' + i} cx={x} cy={y} r={r ?? 2.5} opacity={0.75} />)}
    {figura.cuerpo.map((linea, i) => <polyline key={'c' + i} points={puntos(linea)} />)}
    {figura.cabeza ? <circle cx={figura.cabeza[0]} cy={figura.cabeza[1]} r={3.5} /> : null}
    {figura.articulaciones?.map(([x, y], i) => <circle key={'a' + i} cx={x} cy={y} r={1.75} fill="currentColor" stroke="none" />)}
  </g>;
}

// Pictograma de un ejercicio o icono de interfaz (grupo, lado, cámara o vídeo).
export default function Pictograma(props: { ejercicio?: EjercicioId; icono?: IconoInterfaz; reflejar?: boolean; className?: string }) {
  const figura = props.ejercicio ? PRESENTACION_EJERCICIOS[props.ejercicio].figura : props.icono ? ICONOS_INTERFAZ[props.icono] : null;
  if (!figura) return null;
  return <svg className={props.className} viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor"
    strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <DibujoFigura figura={figura} reflejar={props.reflejar === true} />
  </svg>;
}

// ILUSTRACIÓN DE LA COLOCACIÓN DE LA CÁMARA, vista desde arriba: persona (hombros, cabeza y nariz) y cámara
// abajo con su campo de visión. 'lateral': la persona muestra el costado; 'frontal': mira a la cámara.
export function IlustracionCamara({ vista, className }: { vista: 'lateral' | 'frontal'; className?: string }) {
  const lateral = vista === 'lateral';
  return <svg className={className} viewBox="0 0 96 56" width="96" height="56" fill="none" stroke="currentColor"
    strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {/* Campo de visión de la cámara. */}
    <polyline points="42,42 30,14" strokeDasharray="2 5" opacity={0.5} />
    <polyline points="54,42 66,14" strokeDasharray="2 5" opacity={0.5} />
    {/* Persona vista desde arriba: hombros, cabeza y la nariz que indica hacia dónde mira. */}
    {lateral
      ? <><ellipse cx={48} cy={20} rx={4.5} ry={11} /><circle cx={48} cy={20} r={4} /><polyline points="52,20 56,20" /></>
      : <><ellipse cx={48} cy={20} rx={11} ry={4.5} /><circle cx={48} cy={20} r={4} /><polyline points="48,24 48,28" /></>}
    {/* Cámara. */}
    <rect x={40} y={42} width={16} height={10} rx={2} />
    <circle cx={48} cy={47} r={2} fill="currentColor" stroke="none" />
  </svg>;
}
