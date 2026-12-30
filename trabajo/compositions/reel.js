// Reel "La campera". Un timeline pausado; la escena fotográfica vive en lienzo.js, la app acá.
(function () {
  var DUR = 40, root = document.getElementById('root');
  var tl = gsap.timeline({ paused: true });
  window.__timelines = window.__timelines || {};
  window.__timelines.main = tl;
  var L = Linea(tl, root, { dur: DUR, apertura: false });
  L.el('div', '', root).id = 'techo';

  /* ---------- rótulos y títulos ---------- */
  L.micros([
    ['DICIEMBRE', 'EN EL LOCAL', 0, 2.6],
    ['AGOSTO', 'EL PERCHERO', 2.65, 12.2],
    ['OCTUBRE', 'EL PERCHERO', 12.2, 13.7],
    ['DICIEMBRE', 'EL PERCHERO', 13.7, 20.0],
    ['DICIEMBRE', 'DATOS DE MUESTRA', 20.0, 33.0],
    ['DICIEMBRE', 'EN EL LOCAL', 33.0, DUR]
  ]);
  // el primer rótulo está desde el cuadro 0
  tl.set(root.querySelectorAll('.micro')[0], { opacity: 1 }, 0.36); tl.set(root.querySelectorAll('.micro')[1], { opacity: 1 }, 0.36);
  root.querySelectorAll('.micro')[0].classList.add('fijo'); root.querySelectorAll('.micro')[1].classList.add('fijo');

  // gancho: título completo desde el cuadro 0
  var h = L.el('div', 'titular gancho', root, 'font-size:122px;top:250px', '<span>El cliente</span><span>que no volvió</span><span><em class="acento">no te avisó.</em></span>');
  L.sale(h.querySelectorAll('span'), 2.5);
  L.titulos([
    [132, ['Se olvidó', '<em class="acento">la campera.</em>'], 2.85, 6.4, 252],
    [126, ['Cuando vuelva,', '<em class="acento">se la doy.</em>'], 6.75, 10.4, 254],
    [132, ['Y la campera,', '<em class="acento">ahí.</em>'], 10.8, 15.2, 252],
    [132, ['Venía cada', '<em class="acento">tres semanas.</em>'], 15.45, 18.3, 252],
    [132, ['Ni te diste', '<em class="acento">cuenta.</em>'], 18.45, 20.0, 252],
    [132, ['Quién dejó', '<em class="acento">de venir.</em>'], 20.35, 24.45, 252],
    [126, ['El mensaje', '<em class="acento">lo escribís vos.</em>'], 24.6, 29.75, 254],
    [132, ['Y se queda', '<em class="acento">a cortarse.</em>'], 33.45, 37.0, 252],
    [150, ['Escribile', '<em class="acento">hoy.</em>'], 37.35, DUR, 250]
  ]);

  /* ---------- el teléfono ---------- */
  var clip = L.el('div', '', root); clip.id = 'telclip';
  var tel = L.el('div', '', clip); tel.id = 'tel';
  var scr = L.el('div', 'pant', tel);
  var ini = function (n) { return n.split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2); };
  function fila(n, sub, der, derSub, cls) {
    return '<div class="fila ' + (cls || '') + '"><i class="av">' + ini(n) + '</i><div class="tx"><b>' + n + '</b><span>' + sub + '</span></div><div class="dr"><b>' + der + '</b><span>' + derSub + '</span></div></div>';
  }
  var antes = [['Joaquín Méndez', 'mié 23 dic · Corte', '1 día'], ['Nico Pereira', 'mar 22 dic · Corte + barba', '2 días'], ['Rodrigo Sosa', 'sáb 19 dic · Corte', '5 días'], ['Facundo Lima', 'vie 18 dic · Barba', '6 días'], ['Bruno Cardozo', 'jue 17 dic · Corte', '7 días'], ['Agustín Rey', 'mié 16 dic · Corte + barba', '8 días']];
  var dejo = [['Martín Olivera', 'Última: sáb 8 ago', '138 días'], ['Diego Silvera', 'Última: sáb 5 sep', '110 días'], ['Pablo Techera', 'Última: vie 18 sep', '97 días'], ['Gonzalo Núñez', 'Última: jue 1 oct', '84 días'], ['Lucas Ferreyra', 'Última: sáb 10 oct', '75 días'], ['Santiago Bentos', 'Última: mar 20 oct', '65 días']];

  var lista = L.el('div', 'vista lista', scr);
  lista.setAttribute('data-pantalla', 'clientes-hace-mucho');
  lista.innerHTML = '<div class="enc"><h1>Clientes</h1><p>Barbería Ferreira · 86 clientes</p></div>' +
    '<div class="busca"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>Buscar por nombre o celular</div>' +
    '<div class="chips"><u class="on" id="c-todos">Todos</u><u>Nuevos</u><u>Frecuentes</u><u id="c-hace">Hace mucho</u></div>' +
    '<div class="filas"><div class="grupo" id="g-antes">' + antes.map(function (c) { return fila(c[0], c[1], c[2], 'sin venir'); }).join('') + '</div>' +
    '<div class="grupo" id="g-dejo">' + dejo.map(function (c, i) { return fila(c[0], c[1], c[2], 'sin venir', i ? '' : 'uno'); }).join('') + '</div></div>' +
    '<svg class="aro" viewBox="0 0 640 140"><rect x="6" y="6" width="628" height="128" rx="34" pathLength="1"/></svg>';

  var velo = L.el('div', 'velo', scr);
  var ficha = L.el('div', 'vista ficha', scr);
  ficha.setAttribute('data-pantalla', 'ficha-escribirle');
  ficha.innerHTML = '<i class="asa"></i><div class="quien"><i class="av">MO</i><div><b>Martín Olivera</b><span>Cliente desde marzo de 2026</span></div></div>' +
    '<div class="ult"><span>Última visita</span><b>sáb 8 ago</b><em>Hace 138 días que no viene</em></div>' +
    '<div class="datos"><div><span>Venía cada</span><b>21 días</b></div><div><span>Visitas</span><b>8</b></div><div><span>Gastó</span><b>$ 4.650</b></div></div>' +
    '<div class="hist"><p><span>sáb 8 ago · Corte</span><b>$ 550</b></p><p><span>sáb 18 jul · Corte + barba</span><b>$ 800</b></p><p><span>sáb 27 jun · Corte</span><b>$ 550</b></p></div>' +
    '<div class="bot" id="b-esc"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.7-1.2A9 9 0 1 0 12 3z"/><path d="M8.6 8.2c.3-.6 1.3-.7 1.6 0l.7 1.7-.8 1c.8 1.6 1.9 2.6 3.4 3.3l.9-1 1.8.9c0 1.2-1 1.900-2 1.900-3 0-7-3.800-6.500-6.300z"/></svg>Escribirle</div>' +
    '<div class="bot sec">Agendar turno</div>';

  var wa = L.el('div', 'vista wa', scr);
  wa.setAttribute('data-pantalla', 'whatsapp-mensaje');
  var teclas = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
  function tecla(c) { return '<k data-k="' + c + '">' + c + '</k>'; }
  wa.innerHTML = '<div class="wcab"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg><i class="av">MO</i><div><b>Martín Olivera</b><span>toca para ver la info del contacto</span></div></div>' +
    '<div class="wchat"><u>sáb 18 jul</u><p class="el">¿Tenés lugar hoy a las 18?<s>15:02</s></p><p class="yo">Sí, a las 18 te espero<s>15:05 ✓✓</s></p><u>sáb 8 ago</u><p class="el">Voy llegando, 5 minutos<s>10:54</s></p><p class="yo">Dale, te espero 👌<s>10:55 ✓✓</s></p><u>Hoy</u></div>' +
    '<div class="wbarra"><i class="mas">+</i><div class="campo"><p><span id="escrito"></span><i id="cursor"></i><em id="vacio">Mensaje</em></p></div><i class="env"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 17-2.5-7z"/></svg></i></div>' +
    '<div class="teclado"><div class="fk">' + teclas[0].split('').map(tecla).join('') + '</div><div class="fk">' + teclas[1].split('').map(tecla).join('') + '</div><div class="fk f3"><k class="esp">⇧</k>' + teclas[2].split('').map(tecla).join('') + '<k class="esp">⌫</k></div><div class="fk f4"><k class="esp">123</k><k class="barra" data-k=" ">espacio</k><k class="esp ret">intro</k></div></div>';

  var estado = L.el('div', 'estado', scr, '', '<b>10:42</b><i class="isla"></i><div><svg viewBox="0 0 18 12"><path d="M1 11h2V8H1zM6 11h2V6H6zM11 11h2V3h-2zM16 11h2V1h-2z"/></svg><svg viewBox="0 0 16 12"><path d="M8 11.500l2.500-3a3.800 3.800 0 0 0-5 0zM1 4.500a10 10 0 0 1 14 0l-1.500 1.700a8 8 0 0 0-11 0z"/></svg><span></span></div>');
  var dedo = L.el('div', 'dedo', tel);

  // entrada y salida del teléfono
  tl.set(clip, { visibility: 'hidden' }, 0); tl.set(clip, { visibility: 'visible' }, 19.99); tl.set(clip, { visibility: 'hidden' }, 33.45);
  tl.fromTo(tel, { y: 1500 }, { y: 0, duration: .75, ease: 'expo.out', immediateRender: false }, 19.98);
  tl.to(tel, { y: 1600, duration: .5, ease: 'power3.in' }, 32.92);

  function toque(x, y, t) {
    tl.set(dedo, { left: x, top: y }, t - .3);
    tl.fromTo(dedo, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: .25, ease: 'power2.out', immediateRender: false }, t - .28);
    tl.to(dedo, { scale: .7, duration: .08 }, t - .03);
    tl.to(dedo, { scale: 1.6, opacity: 0, duration: .35, ease: 'power2.out' }, t + .07);
  }
  // Hace mucho
  var chipH = '#c-hace';
  toque(14 + 535, 14 + 348, 21.55);
  tl.to(chipH, { scale: .9, duration: .08 }, 21.52); tl.to(chipH, { scale: 1, duration: .2, ease: 'back.out(3)' }, 21.6);
  tl.set('#c-todos', { className: '' }, 21.6); tl.set(chipH, { className: 'on' }, 21.6);
  var fa = lista.querySelectorAll('#g-antes .fila'), fd = lista.querySelectorAll('#g-dejo .fila');
  tl.set(fd, { opacity: 0, x: 90 }, 0);
  tl.to(fa, { opacity: 0, x: -90, duration: .22, stagger: .025, ease: 'power2.in' }, 21.62);
  tl.to(fd, { opacity: 1, x: 0, duration: .45, stagger: .06, ease: 'expo.out' }, 21.9);
  var aro = lista.querySelector('.aro rect');
  tl.set(aro, { strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }, 0);
  tl.set(aro, { opacity: 1 }, 22.65);
  tl.to(aro, { strokeDashoffset: 0, duration: .55, ease: 'power2.inOut' }, 22.65);
  tl.to(fd[0], { backgroundColor: 'rgba(222,90,34,.20)', duration: .3 }, 23.0);
  tl.to(Array.prototype.slice.call(fd, 1), { opacity: .5, duration: .4 }, 23.0);

  // ficha
  tl.set(ficha, { y: 1400 }, 0); tl.set(velo, { opacity: 0 }, 0);
  tl.to(velo, { opacity: 1, duration: .4 }, 24.4);
  tl.to(ficha, { y: 0, duration: .65, ease: 'expo.out' }, 24.4);
  toque(14 + 326, 14 + 1164, 26.45);
  tl.to('#b-esc', { scale: .95, duration: .1 }, 26.42); tl.to('#b-esc', { scale: 1, duration: .25, ease: 'back.out(3)' }, 26.55);

  // WhatsApp
  tl.set(wa, { x: 700, opacity: 0 }, 0); tl.set(wa, { opacity: 1 }, 26.85);
  tl.to(wa, { x: 0, duration: .55, ease: 'expo.out' }, 26.85);
  tl.set([ficha, lista, velo], { opacity: 0 }, 27.45);
  tl.to('#techo', { opacity: .2, duration: .6 }, 29.7); tl.to('#techo', { opacity: .9, duration: .4 }, 32.85);
  // acercamiento al campo
  tl.set(tel, { transformOrigin: '340px 806px', scale: .9 }, 0);
  tl.to(tel, { scale: 1.30, duration: .9, ease: 'power3.inOut' }, 29.65);
  tl.to(tel, { y: 10, duration: .9, ease: 'power3.inOut' }, 29.65);
  tl.to(tel, { scale: 1.33, duration: 2.3, ease: 'none' }, 30.55);

  // tecleo al ritmo de la voz
  var A = 'Tenés la campera acá.', B = ' ¿Te guardo un lugar?', tiempos = [];
  for (var i = 0; i < A.length; i++) tiempos.push(30.22 + i * (.86 / (A.length - 1)));
  for (var j = 0; j < B.length; j++) tiempos.push(31.36 + j * (.68 / (B.length - 1)));
  var msg = A + B, escrito = wa.querySelector('#escrito'), vacio = wa.querySelector('#vacio'), cursor = wa.querySelector('#cursor');
  function ponTexto(n) { return function () { escrito.textContent = msg.slice(0, n); vacio.style.display = n ? 'none' : 'inline'; }; }
  var sin = { á: 'a', é: 'e', '¿': '', T: 't', '.': '', '?': '' };
  var reloj2 = { n: 0 };
  tiempos.forEach(function (t, k) {
    var c = msg[k], tc = (sin[c] !== undefined ? sin[c] : c);
    var el = tc ? wa.querySelector('k[data-k="' + tc.toLowerCase() + '"]') : null;
    if (el) { tl.set(el, { backgroundColor: '#c8954e', y: -10, scale: 1.18 }, t - .02); tl.set(el, { backgroundColor: el.classList.contains('barra') ? '#6b6b70' : '#6b6b70', y: 0, scale: 1 }, t + .04); }
  });
  // el texto se deriva del tiempo (determinista al saltar de cuadro)
  var tipeo = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; var n = 0; while (n < tiempos.length && tiempos[n] <= v) n++; ponTexto(n)(); cursor.style.opacity = (n > 0 && n < msg.length) || (Math.floor(v * 2) % 2 === 0) ? 1 : 0; } };
  tl.fromTo(tipeo, { t: 0 }, { t: DUR, duration: DUR, ease: 'none', immediateRender: false }, 0);

  /* ---------- cierre ---------- */
  var marca = L.el('div', '', root); marca.id = 'marca';
  marca.innerHTML = '<div class="logo">tup<span class="e">e<svg viewBox="0 0 100 60"><path d="M6 56 C 22 24, 52 6, 96 4 C 100 18, 90 22, 76 24 C 52 28, 34 40, 22 58 Z"/></svg></span></div><div class="arroba">@tupe.app</div>';
  L.entra(marca.querySelector('.logo'), 37.55); L.entra(marca.querySelector('.arroba'), 37.75);

  /* ---------- luz e impactos ---------- */
  L.golpe('#lienzo', .62, 16); L.paso(.62, .18);
  L.fuga(2.45); L.paso(2.6, .35);
  L.destello(900, 12.2, .35); L.destello(760, 13.7, .5, true);
  L.fuga(15.05); L.paso(15.2, .4);
  L.golpe('#lienzo', 16.92, 12);
  L.fuga(19.8); L.destello(980, 20.05, 1, true);
  L.destello(700, 24.45, .6); L.destello(1000, 26.9, .8, true);
  L.destello(1120, 29.75, .6);
  L.fuga(32.85); L.paso(33.1, .25);
  L.golpe('#lienzo', 34.62, 10); L.estallido(780, 800, 34.62, 46, 11); L.destello(800, 34.62, 1, true);
  L.paso(37.0, .25); L.destello(1500, 37.55, .7, true); L.estallido(540, 1650, 37.6, 28, 17);

  var reloj = { _t: 0, get t() { return this._t; }, set t(v) { this._t = v; if (window.lienzoRender) window.lienzoRender(v); } };
  tl.to(reloj, { t: DUR, duration: DUR, ease: 'none' }, 0);
  if (window.lienzoRender) window.lienzoRender(0);
})();
