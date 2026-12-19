// RESULTADO DE UN INTENTO EN EL HISTORIAL, con icono y texto (nunca solo color).
// Solo presentación: el texto es el mismo `resultado` que ya calcula cada analizador.
// - "Correcta" -> marca de verificación.
// - "Sin errores observados; ..." (evaluación parcial) -> círculo de información.
// - Cualquier otro texto son avisos ("Codo desplazado + Tronco...") -> triángulo de aviso.
export default function ResultadoIntento({ texto }: { texto: string }) {
  const tipo = texto === 'Correcta' ? 'ok' : texto.startsWith('Sin errores observados') ? 'parcial' : 'aviso';
  return <span className={'attempt-result attempt-result-' + tipo}>
    <svg className="attempt-result-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {tipo === 'ok' && <polyline points="5,12.5 10,17.5 19,7" />}
      {tipo === 'parcial' && <><circle cx={12} cy={12} r={9} /><polyline points="12,11 12,16.5" /><polyline points="12,7.5 12,7.6" /></>}
      {tipo === 'aviso' && <><polygon points="12,3.5 21.5,20 2.5,20" /><polyline points="12,10 12,14" /><polyline points="12,17 12,17.1" /></>}
    </svg>
    <span>{texto}</span>
  </span>;
}
