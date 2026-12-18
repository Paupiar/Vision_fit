const { test } = require('node:test');
const assert = require('node:assert/strict');
const curl = require('../.test-build/ejercicios/curl.js');
const press = require('../.test-build/ejercicios/pressHombro.js');
const squat = require('../.test-build/ejercicios/sentadilla.js');
const { PARAMETROS_PRESS } = require('../.test-build/ejercicios/parametros.js');
const { esLandmarkValido } = require('../.test-build/mediapipe/dibujo.js');
const { renderToStaticMarkup } = require('react-dom/server');
const React = require('react');
const Detalle = require('../.test-build/components/DetalleIntento.js').default;
const rad = a => a * Math.PI / 180;
const punto = (x, y, visibility = 1) => ({ x, y, visibility });
function tercerPunto(a, b, grados) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return punto(b.x + dx * Math.cos(rad(grados)) - dy * Math.sin(rad(grados)), b.y + dx * Math.sin(rad(grados)) + dy * Math.cos(rad(grados)));
}
function frameCurl(e, a, { codoX = 0, troncoX = 0, hip = true } = {}) {
  const h = punto(troncoX, 0), c = punto(troncoX + codoX, 1);
  return curl.analizarFrameCurl(e, h, c, tercerPunto(h, c, a), hip ? punto(0, 2) : null);
}
function cicloCurl(e, angles = [170, 130, 90, 45, 90, 130, 170], options) {
  return angles.map(a => frameCurl(e, a, options)).at(-1);
}
function framePress(e, ai, ad = ai, { inclinacionIzquierda = 0, inclinacionDerecha = 0, config } = {}) {
  function brazo(hombro, signo, anguloCodo, inclinacion) {
    const anguloBrazo = rad(anguloCodo + inclinacion);
    const codo = punto(hombro.x - signo * 45 * Math.sin(anguloBrazo), hombro.y + 45 * Math.cos(anguloBrazo));
    const muneca = punto(codo.x + signo * 40 * Math.sin(rad(inclinacion)), codo.y - 40 * Math.cos(rad(inclinacion)));
    return [hombro, codo, muneca];
  }
  const ps = [
    ...brazo(punto(100, 100), 1, ai, inclinacionIzquierda),
    ...brazo(punto(200, 100), -1, ad, inclinacionDerecha),
  ];
  return press.analizarPressHombro(e, ...ps, config);
}
function cicloPress(e, angles = [50, 80, 110, 145, 110, 80, 50], options) {
  return angles.map(a => framePress(e, a, a, options)).at(-1);
}
function frameSquat(e, a, inclinacion = 0, visible = true, anguloPie = 0) {
  const c = punto(0, 0), r = punto(0, 1), t = tercerPunto(c, r, a);
  const h = visible ? punto(Math.sin(rad(inclinacion)), -Math.cos(rad(inclinacion))) : null;
  return squat.analizarSentadilla(e, h, c, r, t, anguloPie);
}
function cicloSquat(e, angles = [170, 135, 95, 135, 170], incl = 0, visible = true) {
  return angles.map(a => frameSquat(e, a, incl, visible)).at(-1);
}

test('curl: ciclo normal, contador en flexión y un solo cierre', () => {
  const e = curl.crearEstadoCurl(); cicloCurl(e);
  for (let i=0;i<20;i++) frameCurl(e,170);
  assert.equal(e.repeticiones,1); assert.equal(e.historial.length,1);
  assert.equal(e.historial[0].resultado,'Correcta'); assert.equal(curl.calcularResumenSesion(e.historial).correctas,1);
});
test('curl: flexión incompleta clasificada sin sumar, siguiente intento aislado', () => {
  const e=curl.crearEstadoCurl(); cicloCurl(e,[170,130,100,130,170]); cicloCurl(e);
  assert.equal(e.repeticiones,1); assert.deepEqual(e.historial.map(r=>r.numero),[1,2]);
  assert.deepEqual(e.historial.map(r=>r.errorRango),[true,false]);
  assert.equal(e.historial[0].numeroRepeticion,null); assert.equal(e.historial[1].numeroRepeticion,1);
  const r=curl.calcularResumenSesion(e.historial); assert.equal(r.erroresRango,1); assert.equal(r.correctas,1);
});
test('curl: no cuenta ruido, reposo ni una pose flexionada al iniciar', () => {
  const e=curl.crearEstadoCurl(); cicloCurl(e,[45,90,45]); assert.equal(e.repeticiones,0);
  cicloCurl(e,[170,150,145,150,170]); assert.equal(e.historial.length,0);
  cicloCurl(e,[170,139,140,170]); assert.equal(e.historial.length,0);
});
test('curl: extensión incompleta al volver a flexionar, sin duplicados', () => {
  const e=curl.crearEstadoCurl(); cicloCurl(e,[170,130,45,90,125,90,45,45,45]);
  assert.equal(e.historial.length,1); assert.equal(e.historial[0].errorRango,true);
  assert.equal(e.repeticiones,1); assert.equal(e.historial[0].recorridoCompleto,false);
});
for (const [nombre,opts,codo,tronco] of [['codo',{codoX:.4},true,false],['tronco',{troncoX:.5},false,true],['ambos',{codoX:.4,troncoX:.5},true,true]]) {
  test(`curl: error ${nombre} aislado por intento y persistencia`,()=>{
    const e=curl.crearEstadoCurl(); frameCurl(e,170);
    for(const a of [130,100,80,45,80,130]) frameCurl(e,a,opts);
    frameCurl(e,170); cicloCurl(e);
    assert.equal(e.historial[0].errorCodo,codo); assert.equal(e.historial[0].errorTronco,tronco);
    assert.equal(e.historial[1].resultado,'Correcta');
  });
}
test('curl: pico aislado no activa error técnico',()=>{
  const e=curl.crearEstadoCurl(); frameCurl(e,170); frameCurl(e,130,{codoX:.4});
  for(const a of [90,45,90,170]) frameCurl(e,a);
  assert.equal(e.historial[0].errorCodo,false);
});
test('curl: cadera invisible no da una técnica completamente correcta',()=>{
  const e=curl.crearEstadoCurl(); cicloCurl(e,undefined,{hip:false});
  assert.equal(e.historial[0].evaluacionCompleta,false);
  assert.equal(curl.calcularResumenSesion(e.historial).correctas,0);
});
test('curl: pérdida de seguimiento descarta el ciclo y exige extensión',()=>{
  const e=curl.crearEstadoCurl(); frameCurl(e,170); frameCurl(e,100);
  curl.analizarFrameCurl(e,punto(0,0),punto(0,1,.1),punto(1,1),null);
  frameCurl(e,45); assert.equal(e.repeticiones,0); assert.equal(e.historial.length,0);
  cicloCurl(e); assert.equal(e.historial.length,1);
});

test('sentadilla: profundidad e inclinación son dos reglas independientes',()=>{
  const e=squat.crearEstadoSentadilla(); cicloSquat(e); cicloSquat(e,[170,135,120,135,170]);
  cicloSquat(e,undefined,60); cicloSquat(e,[170,135,120,170],60);
  assert.equal(e.historial.length,4); assert.deepEqual(e.historial.map(r=>[r.errorProfundidad,r.errorTronco]),[[false,false],[true,false],[false,true],[true,true]]);
  const s=squat.calcularResumenSesionSentadilla(e.historial); assert.equal(s.correctas,1); assert.equal(s.profundidadInsuficiente,2); assert.equal(s.excesoInclinacionTronco,2);
});
test('sentadilla: hombro ausente y cobertura parcial no se consideran técnica correcta',()=>{
  const e=squat.crearEstadoSentadilla(); frameSquat(e,170); frameSquat(e,135); frameSquat(e,95,0,false); frameSquat(e,170);
  assert.equal(e.historial[0].evaluacionCompleta,false); assert.equal(squat.calcularResumenSesionSentadilla(e.historial).correctas,0);
});
test('sentadilla: postura inicial baja y pérdida de seguimiento no cierran ciclos falsos',()=>{
  const e=squat.crearEstadoSentadilla(); frameSquat(e,95); frameSquat(e,170); assert.equal(e.repeticiones,0);
  frameSquat(e,95); squat.interrumpirSentadilla(e); frameSquat(e,170); assert.equal(e.repeticiones,0);
  cicloSquat(e); for(let i=0;i<10;i++)frameSquat(e,170); assert.equal(e.repeticiones,1);
});
test('sentadilla: límites heredados incluidos y feedback de poca profundidad',()=>{
  const e=squat.crearEstadoSentadilla(); cicloSquat(e,[170,139,100,170]); assert.equal(e.historial[0].errorProfundidad,false);
  const r=cicloSquat(e,[170,139,110,170]); assert.equal(r.feedbackMovimiento,'Profundidad insuficiente');
});

test('sentadilla: el talón levantado se cuenta por repetición y no se arrastra a la siguiente', () => {
  const estado = squat.crearEstadoSentadilla();
  frameSquat(estado, 170, 0, true, 8);
  frameSquat(estado, 135, 60, true, 24);
  frameSquat(estado, 95, 60, true, 24);
  const aviso = frameSquat(estado, 135, 60, true, 24);
  assert.equal(aviso.feedbackPie, 'Mantén el talón apoyado');
  frameSquat(estado, 170, 0, true, 8);
  for (const angulo of [135, 95, 135, 170]) frameSquat(estado, angulo, 0, true, 8);
  const resumen = squat.calcularResumenSesionSentadilla(estado.historial);
  assert.equal(estado.repeticiones, 2);
  assert.equal(estado.historial[0].errorTronco, true);
  assert.equal(estado.historial[0].errorTalon, true);
  assert.match(estado.historial[0].resultado, /Talón levantado/);
  assert.equal(estado.historial[1].resultado, 'Correcta');
  assert.equal(resumen.talonElevado, 1);
  assert.equal(resumen.correctas, 1);
  assert.match(resumen.errorMasFrecuente, /Talón levantado/);
});

test('sentadilla: un pico, un pie oculto y una referencia ausente se distinguen', () => {
  const estado = squat.crearEstadoSentadilla();
  frameSquat(estado, 170, 0, true, null);
  for (const angulo of [135, 95, 135, 170]) frameSquat(estado, angulo, 0, true, 30);
  frameSquat(estado, 170);
  frameSquat(estado, 135, 0, true, 30);
  frameSquat(estado, 95);
  frameSquat(estado, 135);
  frameSquat(estado, 170);
  frameSquat(estado, 135, 0, true, 25);
  frameSquat(estado, 95, 0, true, null);
  frameSquat(estado, 135, 0, true, 25);
  frameSquat(estado, 170, 0, true, 25);
  assert.deepEqual(estado.historial.map(r => r.errorTalon), [false, false, false]);
  assert.deepEqual(estado.historial.map(r => r.evaluacionCompleta), [false, true, false]);
});

test('sentadilla: el ángulo del pie conserva el signo al cambiar de lado y exige un perfil visible', () => {
  const rodilla = punto(0, 0), tobillo = punto(0, 10);
  const talon = punto(0, 9);
  const izquierda = squat.calcularAnguloPie(talon, punto(-4, 10), rodilla, tobillo);
  const derecha = squat.calcularAnguloPie(talon, punto(4, 10), rodilla, tobillo);
  assert.equal(izquierda, derecha);
  assert.ok(derecha > 0);
  assert.ok(squat.calcularAnguloPie(talon, punto(4, 8), rodilla, tobillo) < 0);
  assert.equal(squat.calcularAnguloPie(talon, punto(0.1, 10), rodilla, tobillo), null);
  assert.equal(squat.calcularAnguloPie(talon, punto(4, 10, 0.2), rodilla, tobillo), null);
});

test('press: ciclo normal conserva conteo al regresar abajo',()=>{
  const e=press.crearEstadoPressHombro(); const r=cicloPress(e);
  assert.equal(r.repeticionSumada,true); assert.equal(e.repeticiones,1); assert.equal(e.historial[0].resultado,'Correcta');
  assert.equal(e.historial[0].evaluacionCompleta,true);
});
test('press: subida transitoria no se clasifica hasta el retorno; intento incompleto visible',()=>{
  const e=press.crearEstadoPressHombro(); framePress(e,50); framePress(e,80); framePress(e,100); assert.equal(e.historial.length,0);
  const r=framePress(e,50); assert.equal(r.intentoFinalizado,true); assert.equal(r.repeticionSumada,false);
  assert.equal(e.historial[0].errorExtension,true); assert.match(r.feedbackMovimiento,/Extensión incompleta/);
  cicloPress(e); assert.equal(e.repeticiones,1); assert.equal(e.historial[1].resultado,'Correcta');
  const s=press.calcularResumenSesionPress(e.historial); assert.equal(s.extensionIncompleta,1); assert.equal(s.completas,1); assert.equal(s.incompletas,1);
});
test('press: ruido pequeño, espera y reposo no crean registros',()=>{
  const e=press.crearEstadoPressHombro(); cicloPress(e,[145,100,145]); assert.equal(e.historial.length,0);
  cicloPress(e,[50,65,70,65,50,50]); assert.equal(e.historial.length,0);
});
test('press: asimetría no se diluye con el reposo entre repeticiones',()=>{
  const e=press.crearEstadoPressHombro(); for(let i=0;i<1000;i++)framePress(e,50);
  for(let i=0;i<5;i++)framePress(e,100,130);
  framePress(e,145); framePress(e,100); framePress(e,50);
  assert.equal(e.historial[0].errorSimetria,true); assert.equal(e.historial[0].errorExtension,false);
});
test('press: extensión configurable independiente del umbral histórico de conteo',()=>{
  const e=press.crearEstadoPressHombro(); const config={...PARAMETROS_PRESS,extensionMinima:155};
  cicloPress(e,undefined,{config}); assert.equal(e.repeticiones,1); assert.equal(e.historial[0].errorExtension,true);
});
test('press: pérdida de un brazo requiere volver abajo y no mezcla simetrías',()=>{
  const e=press.crearEstadoPressHombro(); framePress(e,50); framePress(e,100,130); press.interrumpirPress(e);
  framePress(e,145); framePress(e,50); assert.equal(e.historial.length,0); cicloPress(e);
  assert.equal(e.historial[0].errorSimetria,false);
});
test('press: una inclinación lateral del antebrazo no penaliza un ciclo completo y simétrico', () => {
  const estado = press.crearEstadoPressHombro();
  const opciones = { inclinacionIzquierda: 28 };
  cicloPress(estado, [50, 75, 80, 85, 110, 145, 110, 50], opciones);
  assert.equal(estado.repeticiones, 1);
  assert.equal(estado.historial[0].resultado, 'Correcta');
  assert.equal(estado.historial[0].evaluacionCompleta, true);
  assert.equal(press.calcularResumenSesionPress(estado.historial).correctas, 1);
});
test('calidad: rechaza NaN, infinito, puntos fuera de imagen y baja visibilidad',()=>{
  for(const p of [punto(NaN,.5),punto(.5,Infinity),punto(-.1,.5),punto(.5,1.1),punto(.5,.5,.69)])assert.equal(esLandmarkValido(p),false);
  assert.equal(esLandmarkValido(punto(.5,.5,.7)),true);
  assert.ok(Number.isNaN(curl.calcularAngulo(punto(0,0),punto(0,0),punto(1,1))));
});
test('UI: la tarjeta diferencia intento no contado y cobertura parcial',()=>{
  const e=curl.crearEstadoCurl(); cicloCurl(e,[170,130,100,170],{hip:false});
  const html=renderToStaticMarkup(React.createElement(Detalle,{registro:e.historial[0]}));
  assert.match(html,/Recorrido incompleto/); assert.match(html,/No suma al contador/); assert.match(html,/Evaluación parcial/);
});

test('los picos de un frame no generan intentos incompletos',()=>{
  const c=curl.crearEstadoCurl(); cicloCurl(c,[170,100,170]); assert.equal(c.historial.length,0);
  const p=press.crearEstadoPressHombro(); cicloPress(p,[50,110,50]); assert.equal(p.historial.length,0);
});

test('sentadilla: feedback del fallo permanece legible hasta el siguiente intento',()=>{
  const e=squat.crearEstadoSentadilla(); cicloSquat(e,[170,135,120,170]);
  assert.equal(frameSquat(e,170).feedbackMovimiento,'Profundidad insuficiente');
  frameSquat(e,135); assert.equal(frameSquat(e,95).feedbackMovimiento,'Profundidad alcanzada');
});

// ==================================================
// FLEXIONES (vista lateral)
// ==================================================
// Cuerpo sintético en plancha: hombro en (0,0), cadera 100 px a la izquierda y tobillo colocado para que el
// ángulo hombro-cadera-tobillo sea `cadera` (180 = recto, 210 = cadera caída, 150 = cadera levantada).
// `dePie` pone la cadera debajo del hombro (cuerpo vertical) para comprobar que no cuenta sin plancha.
// Carga perezosa: el módulo se lee dentro de cada test. Con --test-isolation=none, un require que falla al cargar
// el archivo hace que Node descarte en silencio los tests siguientes; así, si falta el módulo, los tests fallan de verdad.
const cargarPerezoso = ruta => new Proxy({}, { get: (_, clave) => require(ruta)[clave] });
const flex = cargarPerezoso('../.test-build/ejercicios/flexiones.js');
function frameFlex(e, a, { cadera = 180, tobillo = true, dePie = false, visCodo = 1 } = {}) {
  const h = punto(0, 0), c = punto(10, 50, visCodo);
  const m = tercerPunto(h, c, a);
  const hip = dePie ? punto(0, 100) : punto(-100, 0);
  const tob = tobillo ? tercerPunto(h, hip, cadera) : null;
  return flex.analizarFlexiones(e, h, c, m, hip, tob);
}
function cicloFlex(e, angles = [170, 135, 110, 85, 110, 135, 170], opts) {
  return angles.map(a => frameFlex(e, a, opts)).at(-1);
}
test('flexiones: repetición completa cuenta al volver arriba y es correcta', () => {
  const e = flex.crearEstadoFlexiones(); const r = cicloFlex(e);
  for (let i = 0; i < 10; i++) frameFlex(e, 170);
  assert.equal(r.repeticionSumada, true); assert.equal(e.repeticiones, 1); assert.equal(e.historial.length, 1);
  assert.equal(e.historial[0].resultado, 'Correcta'); assert.equal(e.historial[0].evaluacionCompleta, true);
  assert.equal(flex.calcularResumenSesionFlexiones(e.historial).correctas, 1);
});
test('flexiones: bajada insuficiente se registra sin sumar y no contamina la siguiente', () => {
  const e = flex.crearEstadoFlexiones(); cicloFlex(e, [170, 135, 115, 105, 115, 135, 170]); cicloFlex(e);
  assert.equal(e.repeticiones, 1); assert.equal(e.historial.length, 2);
  assert.deepEqual(e.historial.map(r => r.errorBajada), [true, false]);
  assert.equal(e.historial[0].numeroRepeticion, null); assert.equal(e.historial[0].recorridoCompleto, false);
  assert.match(e.historial[0].resultado, /Bajada insuficiente/);
  const s = flex.calcularResumenSesionFlexiones(e.historial);
  assert.equal(s.bajadaInsuficiente, 1); assert.equal(s.correctas, 1); assert.equal(s.incompletas, 1);
});
test('flexiones: ruido pequeño, un pico de un fotograma y posición inicial baja no crean registros', () => {
  const e = flex.crearEstadoFlexiones();
  cicloFlex(e, [85, 110, 85]); cicloFlex(e, [170, 150, 145, 150, 170]); cicloFlex(e, [170, 130, 170]);
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
});
test('flexiones: sin posición de plancha (de pie) no cuenta', () => {
  const e = flex.crearEstadoFlexiones(); cicloFlex(e, undefined, { dePie: true });
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
});
for (const [nombre, cadera, direccion] of [['caída', 210, 'caída'], ['levantada', 150, 'levantada']]) {
  test(`flexiones: cadera ${nombre} activa el aviso con su dirección y no pasa al siguiente intento`, () => {
    const e = flex.crearEstadoFlexiones(); frameFlex(e, 170);
    for (const a of [135, 110, 85, 110, 135]) frameFlex(e, a, { cadera });
    frameFlex(e, 170); cicloFlex(e);
    assert.equal(e.historial[0].errorCadera, true); assert.equal(e.historial[0].direccionCadera, direccion);
    assert.match(e.historial[0].resultado, /Cadera caída o levantada/);
    assert.equal(e.historial[1].errorCadera, false); assert.equal(e.historial[1].resultado, 'Correcta');
  });
}
test('flexiones: cadera dentro del margen o un pico de 2 fotogramas no activan el aviso', () => {
  const e = flex.crearEstadoFlexiones(); cicloFlex(e, undefined, { cadera: 190 });
  frameFlex(e, 170); frameFlex(e, 135, { cadera: 205 }); frameFlex(e, 110, { cadera: 205 });
  for (const a of [85, 110, 135, 170]) frameFlex(e, a);
  assert.deepEqual(e.historial.map(r => r.errorCadera), [false, false]);
});
test('flexiones: tobillo perdido deja la cadera no evaluada (ni error ni correcta)', () => {
  const e = flex.crearEstadoFlexiones(); frameFlex(e, 170); frameFlex(e, 135); frameFlex(e, 110, { tobillo: false });
  for (const a of [85, 110, 135, 170]) frameFlex(e, a);
  assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].errorCadera, false);
  assert.equal(e.historial[0].evaluacionCompleta, false); assert.ok(e.historial[0].noEvaluados.length > 0);
  const s = flex.calcularResumenSesionFlexiones(e.historial); assert.equal(s.correctas, 0); assert.equal(s.noEvaluadas, 1);
});
test('flexiones: codo con visibilidad < 0,7 interrumpe y obliga a volver arriba', () => {
  const e = flex.crearEstadoFlexiones(); frameFlex(e, 170); frameFlex(e, 135);
  const r = frameFlex(e, 110, { visCodo: 0.5 }); assert.equal(Number.isFinite(r.anguloCodo), false);
  frameFlex(e, 85); frameFlex(e, 170);
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
  cicloFlex(e); assert.equal(e.repeticiones, 1);
});

// ==================================================
// ADAPTADORES DE LOS EJERCICIOS NUEVOS (puente entre MediaPipe y el analizador)
// ==================================================
// Lienzo falso de 1000x1000 px y 33 landmarks normalizados (0-1) con visibilidad 1 salvo los indicados.
const adaptadores = cargarPerezoso('../.test-build/components/adaptadoresEjercicios.js');
const lienzo = { width: 1000, height: 1000 };
function landmarksDesde(puntosPorIndice) {
  const lista = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.1 }));
  for (const [indice, p] of Object.entries(puntosPorIndice)) lista[indice] = p;
  return lista;
}
test('adaptador flexiones: elige los índices del lado y marca la pérdida de un punto obligatorio', () => {
  const a = adaptadores.ADAPTADORES.flexiones;
  const visibles = { 11: punto(.5, .5), 13: punto(.51, .55), 15: punto(.5, .6), 23: punto(.4, .5), 27: punto(.3, .5) };
  const izquierdo = adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'izquierdo', lienzo);
  assert.equal(izquierdo.faltaObligatorio, false); assert.equal(izquierdo.puntos.hombro.x, 500);
  // Con el lado derecho (12, 14, 16...) esos puntos tienen visibilidad 0,1 -> faltan los obligatorios.
  assert.equal(adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'derecho', lienzo).faltaObligatorio, true);
  // Un tobillo poco visible no es obligatorio: queda en null y no interrumpe.
  const sinTobillo = adaptadores.extraerPuntos(landmarksDesde({ ...visibles, 27: punto(.3, .5, .5) }), a, 'izquierdo', lienzo);
  assert.equal(sinTobillo.faltaObligatorio, false); assert.equal(sinTobillo.puntos.tobillo, null);
});
test('adaptador flexiones: una sesión completa llega al historial y al resumen de la interfaz', () => {
  const sesion = adaptadores.ADAPTADORES.flexiones.crearSesion();
  const h = punto(0, 0), c = punto(10, 50), hip = punto(-100, 0), tob = punto(-200, 0);
  let ultimo;
  for (const a of [170, 135, 110, 85, 110, 135, 170]) ultimo = sesion.analizar({ hombro: h, codo: c, muneca: tercerPunto(h, c, a), cadera: hip, tobillo: tob });
  assert.equal(ultimo.intentoFinalizado, true); assert.equal(ultimo.repeticiones, 1);
  assert.equal(sesion.historial()[0].resultado, 'Correcta'); assert.equal(sesion.resumen().correctas, 1);
  assert.ok(sesion.resumen().metricas.some(m => m.etiqueta === 'Cadera caída o levantada'));
});

// ==================================================
// ZANCADA (vista lateral, pierna delantera)
// ==================================================
// Cadera en (0,0), rodilla delantera en (0,100) y tobillo colocado para que el ángulo de la rodilla sea `a`.
// El hombro se coloca con una inclinación del tronco `incl` respecto a la vertical (como en la sentadilla).
const zancada = cargarPerezoso('../.test-build/ejercicios/zancada.js');
function frameZancada(e, a, { incl = 0, hombro = true, visRodilla = 1 } = {}) {
  const c = punto(0, 0), r = punto(0, 100, visRodilla), t = tercerPunto(c, r, a);
  const h = hombro ? punto(100 * Math.sin(rad(incl)), -100 * Math.cos(rad(incl))) : null;
  return zancada.analizarZancada(e, h, c, r, t);
}
function cicloZancada(e, angles = [170, 135, 115, 95, 115, 135, 170], opts) {
  return angles.map(a => frameZancada(e, a, opts)).at(-1);
}
test('zancada: repetición completa cuenta al volver arriba y es correcta', () => {
  const e = zancada.crearEstadoZancada(); const r = cicloZancada(e);
  for (let i = 0; i < 10; i++) frameZancada(e, 170);
  assert.equal(r.repeticionSumada, true); assert.equal(e.repeticiones, 1); assert.equal(e.historial.length, 1);
  assert.equal(e.historial[0].resultado, 'Correcta'); assert.equal(zancada.calcularResumenSesionZancada(e.historial).correctas, 1);
});
test('zancada: profundidad insuficiente se registra sin sumar y no contamina la siguiente', () => {
  const e = zancada.crearEstadoZancada(); cicloZancada(e, [170, 135, 120, 110, 120, 135, 170]); cicloZancada(e);
  assert.equal(e.repeticiones, 1); assert.deepEqual(e.historial.map(r => r.errorProfundidad), [true, false]);
  assert.equal(e.historial[0].numeroRepeticion, null); assert.match(e.historial[0].resultado, /Profundidad insuficiente/);
  const s = zancada.calcularResumenSesionZancada(e.historial); assert.equal(s.profundidadInsuficiente, 1); assert.equal(s.correctas, 1);
});
test('zancada: ruido, un pico de un fotograma y una posición inicial baja no crean registros', () => {
  const e = zancada.crearEstadoZancada();
  cicloZancada(e, [95, 120, 95]); cicloZancada(e, [170, 150, 145, 170]); cicloZancada(e, [170, 130, 170]);
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
});
test('zancada: usa la misma medida de inclinación del tronco que la sentadilla', () => {
  assert.equal(zancada.calcularInclinacionTronco, squat.calcularInclinacionTronco);
});
test('zancada: inclinación del tronco persistente activa el aviso y no pasa al siguiente intento', () => {
  const e = zancada.crearEstadoZancada(); frameZancada(e, 170);
  for (const a of [135, 115, 95, 115, 135]) frameZancada(e, a, { incl: 40 });
  frameZancada(e, 170); cicloZancada(e);
  assert.deepEqual(e.historial.map(r => r.errorTronco), [true, false]);
  assert.match(e.historial[0].resultado, /Inclinación del tronco/); assert.ok(e.historial[0].inclinacionTroncoMaxima > 35);
});
test('zancada: tronco dentro del margen o un pico de 2 fotogramas no activan el aviso', () => {
  const e = zancada.crearEstadoZancada(); cicloZancada(e, undefined, { incl: 25 });
  frameZancada(e, 170); frameZancada(e, 135, { incl: 45 }); frameZancada(e, 115, { incl: 45 });
  for (const a of [95, 115, 135, 170]) frameZancada(e, a);
  assert.deepEqual(e.historial.map(r => r.errorTronco), [false, false]);
});
test('zancada: hombro perdido deja el tronco no evaluado (ni error ni correcta)', () => {
  const e = zancada.crearEstadoZancada(); frameZancada(e, 170); frameZancada(e, 135); frameZancada(e, 115, { hombro: false });
  for (const a of [95, 115, 135, 170]) frameZancada(e, a);
  assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].errorTronco, false); assert.equal(e.historial[0].evaluacionCompleta, false);
  const s = zancada.calcularResumenSesionZancada(e.historial); assert.equal(s.correctas, 0); assert.equal(s.noEvaluadas, 1);
});
test('zancada: rodilla con visibilidad < 0,7 interrumpe y obliga a volver arriba', () => {
  const e = zancada.crearEstadoZancada(); frameZancada(e, 170); frameZancada(e, 135);
  const r = frameZancada(e, 115, { visRodilla: 0.5 }); assert.equal(Number.isFinite(r.anguloRodilla), false);
  frameZancada(e, 95); frameZancada(e, 170); assert.equal(e.historial.length, 0);
  cicloZancada(e); assert.equal(e.repeticiones, 1);
});
test('adaptador zancada: puntos del lado izquierdo, hombro opcional y sesión completa', () => {
  const a = adaptadores.ADAPTADORES.zancada;
  const visibles = { 23: punto(.5, .4), 25: punto(.5, .6), 27: punto(.45, .8) };
  const sinHombro = adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'izquierdo', lienzo);
  assert.equal(sinHombro.faltaObligatorio, false); assert.equal(sinHombro.puntos.hombro, null);
  assert.equal(adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'derecho', lienzo).faltaObligatorio, true);
  const sesion = a.crearSesion(); const c = punto(0, 0), r = punto(0, 100), h = punto(0, -100);
  let ultimo; for (const ang of [170, 135, 95, 135, 170]) ultimo = sesion.analizar({ hombro: h, cadera: c, rodilla: r, tobillo: tercerPunto(c, r, ang) });
  assert.equal(ultimo.repeticiones, 1); assert.equal(sesion.historial()[0].resultado, 'Correcta');
});

// ==================================================
// ELEVACIONES LATERALES (vista frontal, dos brazos)
// ==================================================
// Hombros en (100,100) y (200,100), caderas justo debajo; cada codo se coloca para que el ángulo
// cadera-hombro-codo sea el indicado (0 = brazo pegado al cuerpo, 90 = a la altura del hombro).
const elev = cargarPerezoso('../.test-build/ejercicios/elevacionesLaterales.js');
function frameElev(e, ai, ad = ai, { visCodo = 1 } = {}) {
  const hi = punto(100, 100), cadi = punto(100, 250), hd = punto(200, 100), cadd = punto(200, 250);
  const ci = tercerPunto(cadi, hi, ai), cd = tercerPunto(cadd, hd, -ad);
  return elev.analizarElevacionesLaterales(e, hi, { ...ci, visibility: visCodo }, cadi, hd, cd, cadd);
}
function cicloElev(e, angles = [15, 40, 70, 85, 70, 40, 15]) {
  return angles.map(a => frameElev(e, a)).at(-1);
}
test('elevaciones: repetición completa cuenta al bajar y es correcta', () => {
  const e = elev.crearEstadoElevaciones(); const r = cicloElev(e);
  assert.equal(r.repeticionSumada, true); assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].resultado, 'Correcta');
  assert.equal(elev.calcularResumenSesionElevaciones(e.historial).correctas, 1);
});
test('elevaciones: elevación insuficiente se registra sin sumar', () => {
  const e = elev.crearEstadoElevaciones(); cicloElev(e, [15, 40, 55, 60, 55, 40, 15]); cicloElev(e);
  assert.equal(e.repeticiones, 1); assert.equal(e.historial.length, 2);
  assert.equal(e.historial[0].numeroRepeticion, null); assert.match(e.historial[0].resultado, /Elevación insuficiente/);
  assert.equal(e.historial[1].resultado, 'Correcta');
});
test('elevaciones: ruido, un pico y una posición inicial alta no crean registros', () => {
  const e = elev.crearEstadoElevaciones();
  cicloElev(e, [85, 60, 85]); cicloElev(e, [15, 25, 15]); cicloElev(e, [15, 50, 15]);
  for (let i = 0; i < 200; i++) frameElev(e, 15);
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
});
test('elevaciones: subir por encima del hombro de forma persistente activa el aviso solo en ese intento', () => {
  const e = elev.crearEstadoElevaciones(); cicloElev(e, [15, 40, 85, 115, 115, 115, 85, 40, 15]); cicloElev(e);
  assert.deepEqual(e.historial.map(r => r.errorAltura), [true, false]);
  assert.match(e.historial[0].resultado, /Subir por encima del hombro/); assert.equal(e.repeticiones, 2);
});
test('elevaciones: un pico de 2 fotogramas por encima del hombro no activa el aviso', () => {
  const e = elev.crearEstadoElevaciones(); cicloElev(e, [15, 40, 85, 115, 115, 85, 40, 15]);
  assert.equal(e.historial[0].errorAltura, false);
});
test('elevaciones: descompensación entre brazos (regla del press) y simetría correcta', () => {
  const e = elev.crearEstadoElevaciones(); frameElev(e, 15); frameElev(e, 40);
  for (let i = 0; i < 5; i++) frameElev(e, 85, 60);
  frameElev(e, 85); frameElev(e, 40); frameElev(e, 15); cicloElev(e);
  assert.deepEqual(e.historial.map(r => r.errorSimetria), [true, false]);
  assert.match(e.historial[0].resultado, /Descompensación entre brazos/);
  const s = elev.calcularResumenSesionElevaciones(e.historial); assert.equal(s.descompensadas, 1); assert.equal(s.correctas, 1);
});
test('elevaciones: codo con visibilidad < 0,7 interrumpe y obliga a volver abajo', () => {
  const e = elev.crearEstadoElevaciones(); frameElev(e, 15); frameElev(e, 50);
  const r = frameElev(e, 70, 70, { visCodo: 0.5 }); assert.equal(Number.isFinite(r.anguloIzquierdo), false);
  frameElev(e, 85); frameElev(e, 15); assert.equal(e.historial.length, 0);
  cicloElev(e); assert.equal(e.repeticiones, 1);
});
test('adaptador elevaciones: bilateral (ignora el lado) y sesión completa', () => {
  const a = adaptadores.ADAPTADORES['elevaciones-laterales'];
  const visibles = { 11: punto(.4, .3), 12: punto(.6, .3), 13: punto(.35, .4), 14: punto(.65, .4), 23: punto(.42, .6), 24: punto(.58, .6) };
  assert.equal(adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'derecho', lienzo).faltaObligatorio, false);
  assert.equal(adaptadores.extraerPuntos(landmarksDesde({ ...visibles, 24: punto(.58, .6, .3) }), a, 'izquierdo', lienzo).faltaObligatorio, true);
  const sesion = a.crearSesion(); const hi = punto(100, 100), cadi = punto(100, 250), hd = punto(200, 100), cadd = punto(200, 250);
  let ultimo; for (const ang of [15, 40, 85, 40, 15]) ultimo = sesion.analizar({ hombroIzquierdo: hi, codoIzquierdo: tercerPunto(cadi, hi, ang), caderaIzquierda: cadi, hombroDerecho: hd, codoDerecho: tercerPunto(cadd, hd, -ang), caderaDerecha: cadd });
  assert.equal(ultimo.repeticiones, 1); assert.equal(sesion.historial()[0].resultado, 'Correcta');
});

// ==================================================
// SENTADILLA FRONTAL (vista frontal, aviso de valgo)
// ==================================================
// Tobillos en y=300 separados 120 px (20 px si `tobillosJuntos`), rodillas en y=200 separadas `ratio` veces la
// distancia entre tobillos, caderas separadas 100 px a una altura relativa `h` (1 = de pie, 0 = muslo paralelo).
const sf = cargarPerezoso('../.test-build/ejercicios/sentadillaFrontal.js');
function frameSF(e, h, { ratio = 1, visRodilla = 1, tobillosJuntos = false } = {}) {
  const sepT = tobillosJuntos ? 20 : 120, sepR = sepT * ratio;
  const ti = punto(150 - sepT / 2, 300), td = punto(150 + sepT / 2, 300);
  const ri = punto(150 - sepR / 2, 200, visRodilla), rd = punto(150 + sepR / 2, 200);
  const ci = punto(100, 200 - h * 100), cd = punto(200, 200 - h * 100);
  return sf.analizarSentadillaFrontal(e, ci, ri, ti, cd, rd, td);
}
function cicloSF(e, alturas = [1, 0.6, 0.4, 0.3, 0.4, 0.6, 1], opts) {
  return alturas.map(h => frameSF(e, h, opts)).at(-1);
}
test('sentadilla frontal: repetición completa cuenta al subir y es correcta', () => {
  const e = sf.crearEstadoSentadillaFrontal(); const r = cicloSF(e);
  for (let i = 0; i < 10; i++) frameSF(e, 1);
  assert.equal(r.repeticionSumada, true); assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].resultado, 'Correcta');
  assert.ok(Math.abs(frameSF(e, 1).alturaRelativa - 1) < 0.01);
});
test('sentadilla frontal: profundidad insuficiente se registra sin sumar', () => {
  const e = sf.crearEstadoSentadillaFrontal(); cicloSF(e, [1, 0.6, 0.5, 0.45, 0.5, 0.6, 1]); cicloSF(e);
  assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].numeroRepeticion, null);
  assert.match(e.historial[0].resultado, /Profundidad insuficiente/); assert.equal(e.historial[1].resultado, 'Correcta');
});
test('sentadilla frontal: ruido, un pico y una posición inicial baja no crean registros', () => {
  const e = sf.crearEstadoSentadillaFrontal();
  cicloSF(e, [0.3, 0.5, 0.3]); cicloSF(e, [1, 0.75, 1]); cicloSF(e, [1, 0.5, 1]);
  assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 0);
});
test('sentadilla frontal: rodillas hacia dentro de forma persistente activan el aviso de valgo solo en ese intento', () => {
  const e = sf.crearEstadoSentadillaFrontal(); frameSF(e, 1);
  for (const h of [0.6, 0.4, 0.3, 0.4, 0.6]) frameSF(e, h, { ratio: 0.6 });
  frameSF(e, 1); cicloSF(e);
  assert.deepEqual(e.historial.map(r => r.errorValgo), [true, false]);
  assert.match(e.historial[0].resultado, /Rodillas hacia dentro \(valgo\)/);
  assert.ok(e.historial[0].ratioRodillasMinimo < 0.65);
  assert.equal(sf.calcularResumenSesionSentadillaFrontal(e.historial).valgo, 1);
});
test('sentadilla frontal: rodillas alineadas o un pico de 2 fotogramas no activan el aviso', () => {
  const e = sf.crearEstadoSentadillaFrontal(); cicloSF(e, undefined, { ratio: 0.9 });
  frameSF(e, 1); frameSF(e, 0.6, { ratio: 0.6 }); frameSF(e, 0.4, { ratio: 0.6 });
  for (const h of [0.3, 0.4, 0.6, 1]) frameSF(e, h);
  assert.deepEqual(e.historial.map(r => r.errorValgo), [false, false]);
});
test('sentadilla frontal: tobillos demasiado juntos dejan el valgo no evaluado (ni error ni correcta)', () => {
  const e = sf.crearEstadoSentadillaFrontal(); cicloSF(e, undefined, { tobillosJuntos: true, ratio: 0.5 });
  assert.equal(e.repeticiones, 1); assert.equal(e.historial[0].errorValgo, false); assert.equal(e.historial[0].evaluacionCompleta, false);
  const s = sf.calcularResumenSesionSentadillaFrontal(e.historial); assert.equal(s.correctas, 0); assert.equal(s.noEvaluadas, 1);
});
test('sentadilla frontal: rodilla con visibilidad < 0,7 interrumpe y obliga a ponerse de pie', () => {
  const e = sf.crearEstadoSentadillaFrontal(); frameSF(e, 1); frameSF(e, 0.6);
  const r = frameSF(e, 0.4, { visRodilla: 0.5 }); assert.equal(Number.isFinite(r.alturaRelativa), false);
  frameSF(e, 0.3); frameSF(e, 1); assert.equal(e.historial.length, 0);
  cicloSF(e); assert.equal(e.repeticiones, 1);
});
test('sentadilla frontal: la sentadilla lateral original no cambia (ejercicio separado)', () => {
  assert.notEqual(sf.analizarSentadillaFrontal, squat.analizarSentadilla);
  const e = squat.crearEstadoSentadilla(); cicloSquat(e); assert.equal(e.historial[0].resultado, 'Correcta');
});
test('adaptador sentadilla frontal: bilateral y sesión completa', () => {
  const a = adaptadores.ADAPTADORES['sentadilla-frontal'];
  const visibles = { 23: punto(.45, .5), 24: punto(.55, .5), 25: punto(.44, .7), 26: punto(.56, .7), 27: punto(.44, .9), 28: punto(.56, .9) };
  assert.equal(adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'derecho', lienzo).faltaObligatorio, false);
  assert.equal(adaptadores.extraerPuntos(landmarksDesde({ ...visibles, 27: punto(.44, .9, .2) }), a, 'derecho', lienzo).faltaObligatorio, true);
  const sesion = a.crearSesion(); let ultimo;
  for (const h of [1, 0.6, 0.3, 0.6, 1]) ultimo = sesion.analizar({ caderaIzquierda: punto(100, 200 - h * 100), rodillaIzquierda: punto(90, 200),
    tobilloIzquierdo: punto(90, 300), caderaDerecha: punto(200, 200 - h * 100), rodillaDerecha: punto(210, 200), tobilloDerecho: punto(210, 300) });
  assert.equal(ultimo.repeticiones, 1); assert.equal(sesion.historial()[0].resultado, 'Correcta');
});

// ==================================================
// GRUPOS DE EJERCICIOS (EMPUJE / TIRÓN / PIERNAS)
// ==================================================
const tipos = cargarPerezoso('../.test-build/ejercicios/tipos.js');
test('grupos: cada ejercicio pertenece a un grupo existente y ningún grupo queda vacío', () => {
  const ids = tipos.GRUPOS_EJERCICIO.map(g => g.id);
  assert.deepEqual(ids, ['empuje', 'tiron', 'piernas']);
  for (const e of tipos.EJERCICIOS) assert.ok(ids.includes(e.grupo), `${e.id} sin grupo válido`);
  for (const id of ids) assert.ok(tipos.EJERCICIOS.some(e => e.grupo === id), `grupo ${id} vacío`);
  // Los 7 ejercicios anteriores siguen en su grupo (los nuevos comprueban su grupo en su propia batería).
  const de = g => tipos.EJERCICIOS.filter(e => e.grupo === g).map(e => e.id);
  for (const id of ['press-hombro', 'flexiones', 'elevaciones-laterales']) assert.ok(de('empuje').includes(id), id);
  assert.ok(de('tiron').includes('curl'));
  for (const id of ['sentadilla', 'zancada', 'sentadilla-frontal']) assert.ok(de('piernas').includes(id), id);
});

// ==================================================
// MOTOR COMÚN DE LOS EJERCICIOS PUSH / PULL / LEGS NUEVOS
// ==================================================
// Definiciones de prueba mínimas: la medida principal es p.v.x y la del aviso p.w.x (null si falta el punto w).
const motor = cargarPerezoso('../.test-build/ejercicios/motorEjercicio.js');
function definicionPrueba({ sentido = 'baja', reglas, postura, referencias } = {}) {
  const baja = sentido === 'baja';
  return { id: 'flexiones', principal: { etiqueta: 'Medida', unidad: '°', sentido, medir: p => p.v ? p.v.x : NaN },
    umbrales: baja ? { reposo: 150, inicio: 130, objetivo: 90, excursionMinima: 30, framesMovimientoMinimos: 3 }
      : { reposo: 30, inicio: 40, objetivo: 80, excursionMinima: 25, framesMovimientoMinimos: 3 },
    textoRecorrido: 'Recorrido insuficiente', postura, referencias, reglas: reglas ?? [],
    textos: { preparar: 'prep', empezar: 'emp', moviendo: 'mov', objetivo: 'obj', perdida: 'perd' } };
}
const reglaW = (tipo, extra = {}) => ({ tipo, id: 'w', texto: 'Aviso W', etiqueta: 'W', unidad: '', extremo: 'max',
  medir: p => p.w ? p.w.x : null, supera: v => v > 10, cumple: v => v >= 5, frames: 3, porcentaje: 50,
  textoNoEvaluado: 'W no evaluado', consejo: 'mal', textoBien: 'bien', ...extra });
const fv = (v, w = 0) => ({ v: punto(v, 0), w: w === null ? null : punto(w, 0) });
function serie(def, e, valores, w) {
  return valores.map((v, i) => motor.analizarEjercicio(def, e, fv(v, Array.isArray(w) ? w[i] : w))).at(-1);
}
test('motor: cuenta al volver al reposo en los dos sentidos (baja y sube)', () => {
  const d1 = definicionPrueba(), e1 = motor.crearEstadoEjercicio(d1);
  const r1 = serie(d1, e1, [170, 125, 100, 85, 120, 160]);
  assert.equal(r1.repeticionSumada, true); assert.equal(e1.repeticiones, 1); assert.equal(e1.historial[0].resultado, 'Correcta');
  const d2 = definicionPrueba({ sentido: 'sube' }), e2 = motor.crearEstadoEjercicio(d2);
  serie(d2, e2, [10, 45, 70, 85, 50, 20]); assert.equal(e2.repeticiones, 1);
});
test('motor: recorrido incompleto se registra sin sumar; ruido y pico de un fotograma se descartan', () => {
  const d = definicionPrueba(), e = motor.crearEstadoEjercicio(d);
  serie(d, e, [170, 125, 110, 115, 160]); assert.equal(e.repeticiones, 0); assert.equal(e.historial.length, 1);
  assert.equal(e.historial[0].numeroRepeticion, null); assert.match(e.historial[0].resultado, /Recorrido insuficiente/);
  serie(d, e, [170, 140, 135, 160]); serie(d, e, [170, 100, 170]); serie(d, e, [85, 120, 85]);
  assert.equal(e.historial.length, 1);
  const s = motor.calcularResumenEjercicio(d, e.historial); assert.equal(s.incompletas, 1); assert.equal(s.correctas, 0);
});
test('motor: la postura incorrecta impide preparar el intento', () => {
  const d = definicionPrueba({ postura: { cumple: p => p.w !== null, texto: 'Postura' } }), e = motor.crearEstadoEjercicio(d);
  serie(d, e, [170, 125, 85, 160], null); assert.equal(e.historial.length, 0);
  serie(d, e, [170, 125, 85, 160], 0); assert.equal(e.repeticiones, 1);
});
test('motor: aviso persistente salta con 3 fotogramas seguidos y no con 2; falta de medida = no evaluado', () => {
  const d = definicionPrueba({ reglas: [reglaW('persistente')] }), e = motor.crearEstadoEjercicio(d);
  serie(d, e, [170, 125, 100, 85, 120, 160], [0, 20, 20, 20, 0, 0]);
  serie(d, e, [170, 125, 100, 85, 120, 160], [0, 20, 20, 0, 20, 0]);
  serie(d, e, [170, 125, 100, 85, 120, 160], [0, 0, null, 0, 0, 0]);
  assert.deepEqual(e.historial.map(r => r.avisos.w), [true, false, false]);
  assert.equal(e.historial[0].medidas.w, 20); assert.match(e.historial[0].resultado, /Aviso W/);
  assert.equal(e.historial[2].evaluacionCompleta, false); assert.deepEqual(e.historial[2].noEvaluados, ['W no evaluado']);
  const s = motor.calcularResumenEjercicio(d, e.historial);
  assert.equal(s.porRegla.w, 1); assert.equal(s.correctas, 1); assert.equal(s.noEvaluadas, 1);
});
test('motor: aviso por porcentaje (como la simetría del press) y aviso de alcance', () => {
  const dp = definicionPrueba({ reglas: [reglaW('porcentaje')] }), ep = motor.crearEstadoEjercicio(dp);
  serie(dp, ep, [170, 125, 100, 85, 120, 160], [0, 20, 20, 20, 0, 0]);
  serie(dp, ep, [170, 125, 100, 85, 120, 160], [0, 20, 0, 0, 0, 0]);
  assert.deepEqual(ep.historial.map(r => r.avisos.w), [true, false]);
  const da = definicionPrueba({ reglas: [reglaW('alcance')] }), ea = motor.crearEstadoEjercicio(da);
  serie(da, ea, [170, 125, 100, 85, 120, 160], [0, 0, 6, 0, 0, 0]);
  serie(da, ea, [170, 125, 100, 85, 120, 160], [0, 0, 0, 0, 0, 0]);
  serie(da, ea, [170, 125, 100, 85, 120, 160], [0, 0, null, 0, 0, 0]);
  assert.deepEqual(ea.historial.map(r => r.avisos.w), [false, true, false]);
  assert.equal(ea.historial[2].evaluacionCompleta, false);
});
test('motor: las referencias se toman en reposo y la pérdida de la medida principal interrumpe', () => {
  const d = definicionPrueba({ referencias: p => ({ base: p.w ? p.w.x : null }),
    reglas: [reglaW('persistente', { medir: (p, ref) => p.w && ref.base !== null ? p.w.x - ref.base : null })] });
  const e = motor.crearEstadoEjercicio(d);
  serie(d, e, [170, 125, 100, 85, 120, 160], [100, 105, 108, 109, 105, 100]);
  assert.equal(e.historial[0].avisos.w, false);
  const r = motor.analizarEjercicio(d, e, { v: null, w: punto(0, 0) });
  assert.equal(Number.isFinite(r.principal), false);
  serie(d, e, [170, 125, 85]); motor.analizarEjercicio(d, e, { v: null, w: null }); serie(d, e, [85, 160]);
  assert.equal(e.historial.length, 1);
});

// ==================================================
// BATERÍA COMÚN PARA LOS EJERCICIOS PUSH / PULL / LEGS NUEVOS
// ==================================================
// Cada ejercicio aporta `construir(valor, opciones)`, que devuelve sus puntos sintéticos con la medida principal
// igual a `valor`, y unas secuencias: completa, parcial y, por aviso, una que lo activa y otra que no.
// Una secuencia es una lista de [valor, opciones].
function ejecutarSecuencia(def, e, construir, secuencia) {
  return secuencia.map(([v, o]) => motor.analizarEjercicio(def, e, construir(v, o ?? {}))).at(-1);
}
function pruebasEjercicio(nombre, cargarDef, construir, casos) {
  const nueva = () => { const d = cargarDef(); return [d, motor.crearEstadoEjercicio(d)]; };
  const sec = valores => valores.map(v => Array.isArray(v) ? v : [v, {}]);
  test(`${nombre}: repetición completa cuenta al volver al reposo y es correcta`, () => {
    const [d, e] = nueva(); const r = ejecutarSecuencia(d, e, construir, sec(casos.completa));
    assert.equal(r.repeticionSumada, true); assert.equal(e.repeticiones, 1);
    assert.equal(e.historial[0].resultado, 'Correcta', JSON.stringify(e.historial[0].medidas));
  });
  test(`${nombre}: recorrido incompleto se registra sin sumar y el siguiente es independiente`, () => {
    const [d, e] = nueva(); ejecutarSecuencia(d, e, construir, sec(casos.parcial)); ejecutarSecuencia(d, e, construir, sec(casos.completa));
    assert.equal(e.repeticiones, 1); assert.equal(e.historial.length, 2);
    assert.equal(e.historial[0].numeroRepeticion, null); assert.ok(e.historial[0].errores.includes(d.textoRecorrido));
    assert.equal(e.historial[1].resultado, 'Correcta');
  });
  test(`${nombre}: un pico de un fotograma no crea registros`, () => {
    const [d, e] = nueva(); const c = casos.completa;
    ejecutarSecuencia(d, e, construir, sec([c[0], c[Math.floor(c.length / 2)], c[0]]));
    assert.equal(e.historial.length, 0);
  });
  test(`${nombre}: un punto obligatorio con visibilidad < 0,7 interrumpe el intento`, () => {
    const [d, e] = nueva(); const c = sec(casos.completa), mitad = Math.floor(c.length / 2);
    ejecutarSecuencia(d, e, construir, c.slice(0, 2));
    const r = motor.analizarEjercicio(d, e, construir(c[2][0], { ...c[2][1], perdida: true }));
    assert.equal(Number.isFinite(r.principal), false);
    ejecutarSecuencia(d, e, construir, c.slice(mitad));
    assert.equal(e.historial.length, 0);
  });
  for (const aviso of casos.avisos) {
    test(`${nombre}: el aviso "${aviso.id}" se activa`, () => {
      const [d, e] = nueva(); ejecutarSecuencia(d, e, construir, sec(aviso.activa));
      assert.equal(e.historial.length, 1); assert.equal(e.historial[0].avisos[aviso.id], true, JSON.stringify(e.historial[0].medidas));
    });
    test(`${nombre}: el aviso "${aviso.id}" no se activa en el caso límite`, () => {
      const [d, e] = nueva(); ejecutarSecuencia(d, e, construir, sec(aviso.noActiva));
      assert.equal(e.historial.length, 1); assert.equal(e.historial[0].avisos[aviso.id], false, JSON.stringify(e.historial[0].medidas));
    });
    if (aviso.noEvaluado) test(`${nombre}: el aviso "${aviso.id}" queda no evaluado si falta su punto`, () => {
      const [d, e] = nueva(); ejecutarSecuencia(d, e, construir, sec(aviso.noEvaluado));
      assert.equal(e.historial[0].avisos[aviso.id], false); assert.equal(e.historial[0].evaluacionCompleta, false);
    });
  }
  test(`${nombre}: adaptador con índices de MediaPipe, obligatorios y sesión completa`, () => {
    const a = adaptadores.ADAPTADORES[casos.id]; assert.ok(a, 'sin adaptador');
    const indices = a.puntos('izquierdo'), visibles = {};
    Object.values(indices).forEach((i, n) => { visibles[i] = punto(0.3 + n * 0.03, 0.3 + n * 0.04); });
    assert.equal(adaptadores.extraerPuntos(landmarksDesde(visibles), a, 'izquierdo', lienzo).faltaObligatorio, false);
    const oculto = indices[a.obligatorios[0]];
    assert.equal(adaptadores.extraerPuntos(landmarksDesde({ ...visibles, [oculto]: punto(.5, .5, .3) }), a, 'izquierdo', lienzo).faltaObligatorio, true);
    const sesion = a.crearSesion(); let ultimo;
    for (const [v, o] of sec(casos.completa)) ultimo = sesion.analizar(construir(v, o ?? {}));
    assert.equal(ultimo.repeticiones, 1); assert.equal(sesion.historial()[0].resultado, 'Correcta');
    const tipo = tipos.EJERCICIOS.find(x => x.id === casos.id); assert.ok(tipo, 'no está en tipos.ts');
    assert.equal(tipo.grupo, casos.grupo); assert.ok(tipo.icono && tipo.descripcion);
  });
}

// ---------- EMPUJE 1: EXTENSIÓN DE TRÍCEPS POR ENCIMA DE LA CABEZA (lateral) ----------
// Hombro en (0,0), codo 50 px por encima girado `brazo` grados, muñeca según el ángulo del codo y cadera debajo
// con inclinación del tronco `tronco`.
const extTri = cargarPerezoso('../.test-build/ejercicios/extensionTriceps.js');
function construirExtTri(a, { brazo = 0, tronco = 0, cadera = true, perdida = false }) {
  const h = punto(0, 0), c = punto(50 * Math.sin(rad(brazo)), -50 * Math.cos(rad(brazo)), perdida ? 0.5 : 1);
  return { hombro: h, codo: c, muneca: tercerPunto(h, c, a),
    cadera: cadera ? punto(100 * Math.sin(rad(tronco)), 100 * Math.cos(rad(tronco))) : null };
}
pruebasEjercicio('extensión de tríceps', () => extTri.DEFINICION_EXTENSION_TRICEPS, construirExtTri, {
  id: 'extension-triceps', grupo: 'empuje',
  completa: [165, 125, 95, 65, 95, 125, 165],
  parcial: [165, 125, 100, 90, 100, 125, 165],
  avisos: [
    { id: 'codo', activa: [165, [125, { brazo: 30 }], [95, { brazo: 30 }], [65, { brazo: 30 }], 95, 125, 165],
      noActiva: [165, [125, { brazo: 30 }], [95, { brazo: 30 }], 65, 95, [125, { brazo: 15 }], 165] },
    { id: 'tronco', activa: [165, [125, { tronco: 25 }], [95, { tronco: 25 }], [65, { tronco: 25 }], 95, 125, 165],
      noActiva: [165, [125, { tronco: 25 }], [95, { tronco: 25 }], 65, [95, { tronco: 10 }], 125, 165],
      noEvaluado: [165, 125, [95, { cadera: false }], 65, 95, 125, 165] },
  ],
});

// ---------- EMPUJE 2: ELEVACIONES FRONTALES (lateral) ----------
// Hombro en (0,0), cadera debajo con inclinación `tronco` y codo colocado para que cadera-hombro-codo = a.
const elevFront = cargarPerezoso('../.test-build/ejercicios/elevacionesFrontales.js');
function construirElevFront(a, { tronco = 0, perdida = false }) {
  const h = punto(0, 0), cad = punto(100 * Math.sin(rad(tronco)), 100 * Math.cos(rad(tronco)));
  return { hombro: h, cadera: cad, codo: { ...tercerPunto(cad, h, a), visibility: perdida ? 0.5 : 1 } };
}
pruebasEjercicio('elevaciones frontales', () => elevFront.DEFINICION_ELEVACIONES_FRONTALES, construirElevFront, {
  id: 'elevaciones-frontales', grupo: 'empuje',
  completa: [15, 45, 65, 85, 65, 45, 15],
  parcial: [15, 45, 60, 65, 60, 45, 15],
  avisos: [
    { id: 'altura', activa: [15, 45, 85, 110, 110, 110, 85, 45, 15], noActiva: [15, 45, 85, 110, 110, 100, 85, 45, 15] },
    { id: 'tronco', activa: [15, [45, { tronco: 25 }], [65, { tronco: 25 }], [85, { tronco: 25 }], 65, 45, 15],
      noActiva: [15, [45, { tronco: 25 }], [65, { tronco: 25 }], 85, [65, { tronco: 10 }], 45, 15] },
  ],
});

// ---------- EMPUJE 3: PATADA DE TRÍCEPS (lateral, tronco inclinado) ----------
// Hombro en (0,0), cadera con inclinación `tronco` (60º por defecto), brazo paralelo al tronco (+`brazo` grados)
// y muñeca según el ángulo del codo.
const patada = cargarPerezoso('../.test-build/ejercicios/patadaTriceps.js');
function construirPatada(a, { brazo = 0, tronco = 60, cadera = true, perdida = false }) {
  const h = punto(0, 0), u = rad(60 + brazo), c = punto(50 * Math.sin(u), 50 * Math.cos(u), perdida ? 0.5 : 1);
  return { hombro: h, codo: c, muneca: tercerPunto(h, c, a),
    cadera: cadera ? punto(100 * Math.sin(rad(tronco)), 100 * Math.cos(rad(tronco))) : null };
}
pruebasEjercicio('patada de tríceps', () => patada.DEFINICION_PATADA_TRICEPS, construirPatada, {
  id: 'patada-triceps', grupo: 'empuje',
  completa: [90, 115, 135, 155, 135, 115, 90],
  parcial: [90, 115, 125, 130, 125, 115, 90],
  avisos: [
    { id: 'codo', activa: [90, [115, { brazo: 30 }], [135, { brazo: 30 }], [155, { brazo: 30 }], 135, 115, 90],
      noActiva: [90, [115, { brazo: 30 }], [135, { brazo: 30 }], 155, [135, { brazo: 15 }], 115, 90] },
    { id: 'tronco', activa: [90, [115, { tronco: 15 }], [135, { tronco: 15 }], [155, { tronco: 15 }], 135, 115, 90],
      noActiva: [90, [115, { tronco: 15 }], [135, { tronco: 15 }], 155, [135, { tronco: 35 }], 115, 90],
      noEvaluado: [90, 115, [135, { cadera: false }], 155, 135, 115, 90] },
  ],
});

// ---------- EMPUJE 4: FONDOS EN PARALELAS (lateral) ----------
// Hombro en (0,0), codo detrás y debajo, muñeca según el ángulo del codo, cadera con inclinación `tronco` (20º).
const fondos = cargarPerezoso('../.test-build/ejercicios/fondos.js');
function construirFondos(a, { tronco = 20, cadera = true, perdida = false }) {
  const h = punto(0, 0), c = punto(-10, 50, perdida ? 0.5 : 1);
  return { hombro: h, codo: c, muneca: tercerPunto(h, c, a),
    cadera: cadera ? punto(100 * Math.sin(rad(tronco)), 100 * Math.cos(rad(tronco))) : null };
}
pruebasEjercicio('fondos', () => fondos.DEFINICION_FONDOS, construirFondos, {
  id: 'fondos', grupo: 'empuje',
  completa: [165, 135, 110, 90, 110, 135, 165],
  parcial: [165, 135, 115, 105, 115, 135, 165],
  avisos: [
    { id: 'tronco', activa: [165, [135, { tronco: 55 }], [110, { tronco: 55 }], [90, { tronco: 55 }], 110, 135, 165],
      noActiva: [165, [135, { tronco: 55 }], [110, { tronco: 55 }], [90, { tronco: 40 }], 110, 135, 165],
      noEvaluado: [165, 135, [110, { cadera: false }], 90, 110, 135, 165] },
  ],
});

// ---------- EMPUJE 5: FLEXIONES EN PICA (lateral, cadera alta en "V") ----------
// Hombro en (0,0), codo debajo, muñeca según el ángulo del codo (por debajo del hombro), cadera arriba y atrás y
// tobillo colocado para que hombro-cadera-tobillo = `cadera` (100º = pica). `invertir` refleja la figura en
// vertical (manos por encima de los hombros: no es la postura de la pica).
const pica = cargarPerezoso('../.test-build/ejercicios/flexionesPica.js');
function construirPica(a, { cadera = 100, tobillo = true, perdida = false, invertir = false }) {
  const h = punto(0, 0), c = punto(10, 50, perdida ? 0.5 : 1), cad = punto(-80, -60);
  const p = { hombro: h, codo: c, muneca: tercerPunto(h, c, a), cadera: cad, tobillo: tobillo ? tercerPunto(h, cad, cadera) : null };
  if (invertir) for (const k of Object.keys(p)) if (p[k]) p[k] = { ...p[k], y: -p[k].y };
  return p;
}
pruebasEjercicio('flexiones en pica', () => pica.DEFINICION_FLEXIONES_PICA, construirPica, {
  id: 'flexiones-pica', grupo: 'empuje',
  completa: [170, 135, 110, 90, 110, 135, 170],
  parcial: [170, 135, 115, 105, 115, 135, 170],
  avisos: [
    { id: 'cadera', activa: [170, [135, { cadera: 160 }], [110, { cadera: 160 }], [90, { cadera: 160 }], 110, 135, 170],
      noActiva: [170, [135, { cadera: 160 }], [110, { cadera: 160 }], [90, { cadera: 130 }], 110, 135, 170],
      noEvaluado: [170, 135, [110, { tobillo: false }], 90, 110, 135, 170] },
  ],
});
test('flexiones en pica: con las manos por encima de los hombros (no es la postura) no cuenta', () => {
  const d = pica.DEFINICION_FLEXIONES_PICA, e = motor.crearEstadoEjercicio(d);
  ejecutarSecuencia(d, e, construirPica, [170, 135, 110, 90, 110, 135, 170].map(v => [v, { invertir: true }]));
  assert.equal(e.historial.length, 0);
});

// ---------- TIRÓN 1: REMO INCLINADO CON BARRA (lateral, tronco inclinado) ----------
// Cadera en (0,0), hombro a 100 px con inclinación `tronco` (70º por defecto), brazo colgando 50 px y muñeca
// según el ángulo del codo.
const remo = cargarPerezoso('../.test-build/ejercicios/remo.js');
function construirRemo(a, { tronco = 70, perdida = false }) {
  const cad = punto(0, 0), h = punto(100 * Math.sin(rad(tronco)), -100 * Math.cos(rad(tronco)));
  const c = punto(h.x, h.y + 50, perdida ? 0.5 : 1);
  return { hombro: h, codo: c, muneca: tercerPunto(h, c, a), cadera: cad };
}
const casosRemo = id => ({
  id, grupo: 'tiron',
  completa: [165, 130, 105, 85, 105, 130, 165],
  parcial: [165, 130, 115, 110, 115, 130, 165],
  avisos: [
    { id: 'tronco', activa: [165, [130, { tronco: 50 }], [105, { tronco: 50 }], [85, { tronco: 50 }], 105, 130, 165],
      noActiva: [165, [130, { tronco: 50 }], [105, { tronco: 50 }], [85, { tronco: 60 }], 105, 130, 165] },
  ],
});
pruebasEjercicio('remo con barra', () => remo.DEFINICION_REMO_BARRA, construirRemo, casosRemo('remo-barra'));
test('remo con barra: de pie (tronco casi vertical) no cuenta', () => {
  const d = remo.DEFINICION_REMO_BARRA, e = motor.crearEstadoEjercicio(d);
  ejecutarSecuencia(d, e, construirRemo, [165, 130, 105, 85, 105, 130, 165].map(v => [v, { tronco: 10 }]));
  assert.equal(e.historial.length, 0);
});

// ---------- TIRÓN 2: REMO CON MANCUERNA A UNA MANO (lateral) ----------
// Misma geometría que el remo con barra: en 2D se mide igual, con sus propios parámetros.
pruebasEjercicio('remo con mancuerna', () => remo.DEFINICION_REMO_MANCUERNA, construirRemo, casosRemo('remo-mancuerna'));

// ---------- TIRÓN 3: DOMINADAS (frontal, dos brazos) ----------
// Hombros en (100,100) y (200,100), codos arriba y hacia fuera, muñecas según el ángulo de cada codo (`a` y `ad`).
// La nariz queda por debajo de las muñecas ('abajo'), por encima ('arriba') o no se ve (null).
const dominadas = cargarPerezoso('../.test-build/ejercicios/dominadas.js');
function construirDominadas(a, { ad = a, barbilla = 'abajo', perdida = false }) {
  const hi = punto(100, 100), hd = punto(200, 100), ci = punto(70, 60, perdida ? 0.5 : 1), cd = punto(230, 60);
  const mi = tercerPunto(hi, ci, a), md = tercerPunto(hd, cd, -ad);
  const nariz = barbilla === null ? null : punto(150, barbilla === 'arriba' ? Math.min(mi.y, md.y) - 10 : Math.max(mi.y, md.y) + 10);
  return { hombroIzquierdo: hi, codoIzquierdo: ci, munecaIzquierda: mi, hombroDerecho: hd, codoDerecho: cd, munecaDerecha: md, nariz };
}
const arriba = { barbilla: 'arriba' };
pruebasEjercicio('dominadas', () => dominadas.DEFINICION_DOMINADAS, construirDominadas, {
  id: 'dominadas', grupo: 'tiron',
  completa: [165, 130, 105, [85, arriba], 105, 130, 165],
  parcial: [165, 130, 115, 110, 115, 130, 165],
  avisos: [
    { id: 'barbilla', activa: [165, 130, 105, 85, 105, 130, 165], noActiva: [165, 130, 105, [85, arriba], 105, 130, 165],
      noEvaluado: [165, 130, 105, 85, 105, 130, 165].map(v => [v, { barbilla: null }]) },
    { id: 'simetria', activa: [165, [130, { ad: 105 }], [105, { ad: 80 }], [85, { ...arriba, ad: 60 }], 105, 130, 165],
      noActiva: [165, [130, { ad: 105 }], 105, [85, arriba], 105, 130, 165] },
  ],
});
test('dominadas: con los brazos abajo (no colgado) no cuenta', () => {
  const d = dominadas.DEFINICION_DOMINADAS, e = motor.crearEstadoEjercicio(d);
  const abajo = (v, o) => { const p = construirDominadas(v, o); for (const k of Object.keys(p)) if (p[k]) p[k] = { ...p[k], y: 200 - p[k].y }; return p; };
  ejecutarSecuencia(d, e, abajo, [165, 130, 105, 85, 105, 130, 165].map(v => [v, {}]));
  assert.equal(e.historial.length, 0);
});

// ---------- TIRÓN 4: REMO INVERTIDO (lateral, cuerpo inclinado bajo la barra) ----------
// Cadera en (0,0), hombro a 100 px con inclinación `tronco` (70º por defecto), brazo hacia la barra (arriba) y
// muñeca según el ángulo del codo; tobillo colocado para que hombro-cadera-tobillo = `cadera` (180 = recto).
const remoInv = cargarPerezoso('../.test-build/ejercicios/remoInvertido.js');
function construirRemoInv(a, { tronco = 70, cadera = 180, tobillo = true, perdida = false }) {
  const cad = punto(0, 0), h = punto(100 * Math.sin(rad(tronco)), -100 * Math.cos(rad(tronco)));
  const c = punto(h.x, h.y - 50, perdida ? 0.5 : 1);
  return { hombro: h, codo: c, muneca: tercerPunto(h, c, a), cadera: cad, tobillo: tobillo ? tercerPunto(h, cad, cadera) : null };
}
pruebasEjercicio('remo invertido', () => remoInv.DEFINICION_REMO_INVERTIDO, construirRemoInv, {
  id: 'remo-invertido', grupo: 'tiron',
  completa: [165, 130, 105, 85, 105, 130, 165],
  parcial: [165, 130, 115, 110, 115, 130, 165],
  avisos: [
    { id: 'cadera', activa: [165, [130, { cadera: 150 }], [105, { cadera: 150 }], [85, { cadera: 150 }], 105, 130, 165],
      noActiva: [165, [130, { cadera: 150 }], [105, { cadera: 150 }], [85, { cadera: 165 }], 105, 130, 165],
      noEvaluado: [165, 130, [105, { tobillo: false }], 85, 105, 130, 165] },
  ],
});
test('remo invertido: de pie (tronco casi vertical) no cuenta', () => {
  const d = remoInv.DEFINICION_REMO_INVERTIDO, e = motor.crearEstadoEjercicio(d);
  ejecutarSecuencia(d, e, construirRemoInv, [165, 130, 105, 85, 105, 130, 165].map(v => [v, { tronco: 10 }]));
  assert.equal(e.historial.length, 0);
});

// ---------- TIRÓN 5: JALÓN AL PECHO (frontal, dos brazos) ----------
// Misma geometría que las dominadas (hombros, codos y muñecas por encima), sin nariz.
const jalon = cargarPerezoso('../.test-build/ejercicios/jalonPecho.js');
const construirJalon = (a, o) => { const p = construirDominadas(a, o); delete p.nariz; return p; };
pruebasEjercicio('jalón al pecho', () => jalon.DEFINICION_JALON_PECHO, construirJalon, {
  id: 'jalon-pecho', grupo: 'tiron',
  completa: [165, 130, 105, 85, 105, 130, 165],
  parcial: [165, 130, 115, 110, 115, 130, 165],
  avisos: [
    { id: 'simetria', activa: [165, [130, { ad: 105 }], [105, { ad: 80 }], [85, { ad: 60 }], 105, 130, 165],
      noActiva: [165, [130, { ad: 105 }], 105, 85, 105, 130, 165] },
  ],
});
test('jalón al pecho: con los brazos abajo no cuenta (no es la postura)', () => {
  const d = jalon.DEFINICION_JALON_PECHO, e = motor.crearEstadoEjercicio(d);
  const abajo = v => { const p = construirJalon(v, {}); for (const k of Object.keys(p)) p[k] = { ...p[k], y: 200 - p[k].y }; return p; };
  ejecutarSecuencia(d, e, abajo, [165, 130, 105, 85, 105, 130, 165].map(v => [v, {}]));
  assert.equal(e.historial.length, 0);
});

// ---------- PIERNAS 1: SENTADILLA BÚLGARA (lateral, pierna delantera) ----------
// Cadera en (0,0), rodilla debajo, tobillo según el ángulo de la rodilla y hombro con inclinación `tronco`.
const bulgara = cargarPerezoso('../.test-build/ejercicios/sentadillaBulgara.js');
function construirBulgara(a, { tronco = 10, hombro = true, perdida = false }) {
  const c = punto(0, 0), r = punto(0, 100, perdida ? 0.5 : 1);
  return { cadera: c, rodilla: r, tobillo: tercerPunto(c, r, a),
    hombro: hombro ? punto(100 * Math.sin(rad(tronco)), -100 * Math.cos(rad(tronco))) : null };
}
pruebasEjercicio('sentadilla búlgara', () => bulgara.DEFINICION_SENTADILLA_BULGARA, construirBulgara, {
  id: 'sentadilla-bulgara', grupo: 'piernas',
  completa: [170, 135, 115, 95, 115, 135, 170],
  parcial: [170, 135, 115, 108, 115, 135, 170],
  avisos: [
    { id: 'tronco', activa: [170, [135, { tronco: 45 }], [115, { tronco: 45 }], [95, { tronco: 45 }], 115, 135, 170],
      noActiva: [170, [135, { tronco: 45 }], [115, { tronco: 45 }], [95, { tronco: 30 }], 115, 135, 170],
      noEvaluado: [170, 135, [115, { hombro: false }], 95, 115, 135, 170] },
  ],
});

// ---------- PIERNAS 2: PESO MUERTO RUMANO (lateral) ----------
// Cadera en (0,0), rodilla debajo, hombro colocado para que hombro-cadera-rodilla = a, tobillo según el ángulo de
// la rodilla (`rodilla`, 170 por defecto) y muñeca bajo el hombro separada del tobillo `barra` tibias en horizontal.
const rumano = cargarPerezoso('../.test-build/ejercicios/pesoMuertoRumano.js');
function construirRumano(a, { rodilla = 170, barra = 0, muneca = true, perdida = false }) {
  const c = punto(0, 0), r = punto(0, 100), t = tercerPunto(c, r, rodilla), h = tercerPunto(r, c, a);
  return { hombro: h, cadera: { ...c, visibility: perdida ? 0.5 : 1 }, rodilla: r, tobillo: t,
    muneca: muneca ? punto(t.x + barra * 100, h.y + 60) : null };
}
pruebasEjercicio('peso muerto rumano', () => rumano.DEFINICION_PESO_MUERTO_RUMANO, construirRumano, {
  id: 'peso-muerto-rumano', grupo: 'piernas',
  completa: [175, 145, 125, 105, 125, 145, 175],
  parcial: [175, 145, 125, 120, 125, 145, 175],
  avisos: [
    { id: 'rodilla', activa: [175, [145, { rodilla: 120 }], [125, { rodilla: 120 }], [105, { rodilla: 120 }], 125, 145, 175],
      noActiva: [175, [145, { rodilla: 120 }], [125, { rodilla: 120 }], [105, { rodilla: 150 }], 125, 145, 175] },
    { id: 'barra', activa: [175, [145, { barra: 0.8 }], [125, { barra: 0.8 }], [105, { barra: 0.8 }], 125, 145, 175],
      noActiva: [175, [145, { barra: 0.8 }], [125, { barra: 0.8 }], [105, { barra: 0.3 }], 125, 145, 175],
      noEvaluado: [175, 145, [125, { muneca: false }], 105, 125, 145, 175] },
  ],
});

// ---------- PIERNAS 3: HIP THRUST (lateral, espalda apoyada en un banco) ----------
// Cadera en (0,0), hombro fijo con el tronco casi horizontal, rodilla colocada para que hombro-cadera-rodilla = a
// y tobillo según el ángulo de la rodilla (`rodilla`, 90 por defecto). `dePie` pone el tronco vertical.
const hipThrust = cargarPerezoso('../.test-build/ejercicios/hipThrust.js');
function construirHipThrust(a, { rodilla = 90, tobillo = true, dePie = false, perdida = false }) {
  const c = punto(0, 0), h = dePie ? punto(0, -100) : punto(-100, -30), r = tercerPunto(h, c, a);
  return { hombro: h, cadera: c, rodilla: { ...r, visibility: perdida ? 0.5 : 1 },
    tobillo: tobillo ? tercerPunto(c, r, rodilla) : null };
}
pruebasEjercicio('hip thrust', () => hipThrust.DEFINICION_HIP_THRUST, construirHipThrust, {
  id: 'hip-thrust', grupo: 'piernas',
  completa: [115, 145, 160, 175, 160, 145, 115],
  parcial: [115, 145, 155, 160, 155, 145, 115],
  avisos: [
    { id: 'rodilla', activa: [115, [145, { rodilla: 130 }], [160, { rodilla: 130 }], [175, { rodilla: 130 }], 160, 145, 115],
      noActiva: [115, [145, { rodilla: 130 }], [160, { rodilla: 130 }], [175, { rodilla: 110 }], 160, 145, 115],
      noEvaluado: [115, 145, [160, { tobillo: false }], 175, 160, 145, 115] },
  ],
});
test('hip thrust: de pie (tronco vertical) no cuenta', () => {
  const d = hipThrust.DEFINICION_HIP_THRUST, e = motor.crearEstadoEjercicio(d);
  ejecutarSecuencia(d, e, construirHipThrust, [115, 145, 160, 175, 160, 145, 115].map(v => [v, { dePie: true }]));
  assert.equal(e.historial.length, 0);
});

// ---------- PIERNAS 4: STEP-UP (lateral, pierna apoyada en el cajón) ----------
// Misma geometría que la sentadilla búlgara: cadera, rodilla, tobillo según el ángulo y hombro con `tronco`.
const stepUp = cargarPerezoso('../.test-build/ejercicios/stepUp.js');
pruebasEjercicio('step-up', () => stepUp.DEFINICION_STEP_UP, construirBulgara, {
  id: 'step-up', grupo: 'piernas',
  completa: [95, 130, 150, 170, 150, 130, 95],
  parcial: [95, 130, 145, 150, 145, 130, 95],
  avisos: [
    { id: 'tronco', activa: [95, [130, { tronco: 40 }], [150, { tronco: 40 }], [170, { tronco: 40 }], 150, 130, 95],
      noActiva: [95, [130, { tronco: 40 }], [150, { tronco: 40 }], [170, { tronco: 25 }], 150, 130, 95],
      noEvaluado: [95, 130, [150, { hombro: false }], 170, 150, 130, 95] },
  ],
});

// ---------- PIERNAS 5: ELEVACIÓN DE TALONES (lateral) ----------
// Rodilla en (0,0), tobillo debajo, punta del pie en el suelo y talón levantado `a` grados (pie de 60 px);
// cadera según el ángulo de la rodilla (`rodilla`, 178 por defecto).
const talones = cargarPerezoso('../.test-build/ejercicios/elevacionTalones.js');
function construirTalones(a, { rodilla = 178, cadera = true, perdida = false }) {
  const r = punto(0, 0), t = punto(0, 100, perdida ? 0.5 : 1);
  return { rodilla: r, tobillo: t, puntaPie: punto(60, 120), talon: punto(60 - 60 * Math.cos(rad(a)), 120 - 60 * Math.sin(rad(a))),
    cadera: cadera ? tercerPunto(t, r, rodilla) : null };
}
pruebasEjercicio('elevación de talones', () => talones.DEFINICION_ELEVACION_TALONES, construirTalones, {
  id: 'elevacion-talones', grupo: 'piernas',
  completa: [2, 13, 17, 24, 17, 13, 2],
  parcial: [2, 13, 16, 18, 16, 13, 2],
  avisos: [
    { id: 'rodilla', activa: [2, [13, { rodilla: 145 }], [17, { rodilla: 145 }], [24, { rodilla: 145 }], 17, 13, 2],
      noActiva: [2, [13, { rodilla: 145 }], [17, { rodilla: 145 }], [24, { rodilla: 170 }], 17, 13, 2],
      noEvaluado: [2, 13, [17, { cadera: false }], 24, 17, 13, 2] },
  ],
});
