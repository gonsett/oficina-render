p='compositions/reel.js'; s=open(p,encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
def bloque(ini, fin, nuevo):
    global s
    a=s.index(ini); b=s.index(fin,a); s=s[:a]+nuevo+s[b:]

# velo detrás de los titulares de la Muralla
r("/* ---------- la app (7–11 s) ---------- */","""var velo = L.el('div', '', root); velo.id = 'velo'; visible(velo, 13.4, 25.2);
  tl.fromTo(velo, { opacity: 0 }, { opacity: 1, duration: .5, immediateRender: false }, 13.4); tl.fromTo(velo, { opacity: 1 }, { opacity: 0, duration: .5, immediateRender: false }, 24.7);

  /* ---------- la app (7–11 s) ---------- */""")

# mapa real
bloque("var calles = '';","var app = cap('app', 5,","var M = window.MAPA;\n  ")
r("""<g class="calles">' + calles + '</g><path class="rec" pathLength="1000" d="M50 340 L96 270 L214 256 L232 172 L356 158 L372 92 L470 80 L512 140 L604 122"/><circle cx="50" cy="340" r="11" class="ini"/><circle class="yo" r="14" cx="540" cy="134"/></svg><span>Parque y avenida del barrio</span></div>""",
  """<path class="verde" d="' + M.verde + '"/><g class="calles"><path d="' + M.calles + '"/></g><path class="aven" d="' + M.aven + '"/><path class="rec" pathLength="1000" d="' + M.ruta + '"/><circle cx="' + M.ini[0] + '" cy="' + M.ini[1] + '" r="11" class="ini"/><circle class="yo" r="14" cx="' + M.fin[0] + '" cy="' + M.fin[1] + '"/></svg><span>Parque y avenida del barrio</span><u>© OpenStreetMap</u></div>""")

# medalla: canto de metal en vector (antialias), sin copias apiladas
r("""var canto = ''; for (var c = 16; c >= 1; c--) canto += '<img class="canto" style="transform:translateZ(' + (-c * 2.6) + 'px)" src="' + I + 'medalla.webp" alt="">';""",
  """var gm = function (id, x2, stops) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + x2 + '" y2="1">' + stops.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '"/>'; }).join('') + '</linearGradient>'; };
  var moneda = '<svg class="moneda" viewBox="0 0 900 900"><defs>' +
    gm('mCanto', 0, [[0, '#fff0bd'], [.14, '#c8902f'], [.3, '#6b4210'], [.47, '#e9b552'], [.52, '#fff6d2'], [.6, '#b37a22'], [.8, '#56340c'], [1, '#d9a445']]) +
    gm('mAro', 1, [[0, '#fff3c4'], [.3, '#b98328'], [.55, '#f4cd72'], [.8, '#7a4c13'], [1, '#e8b85a']]) +
    '<linearGradient id="mBr" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="90"><stop offset="0" stop-color="#fff2cc" stop-opacity="0"/><stop offset=".5" stop-color="#fff2cc" stop-opacity=".55"/><stop offset="1" stop-color="#fff2cc" stop-opacity="0"/></linearGradient>' +
    '<clipPath id="mCl"><circle cx="450" cy="450" r="446"/></clipPath></defs>' +
    '<path class="canto" fill="url(#mCanto)"/><path class="estrias" fill="none" stroke="rgba(48,26,4,.55)" stroke-width="3"/><path class="filo" fill="none" stroke="#ffe9ae" stroke-width="3"/>' +
    '<g class="frente"><image href="' + I + 'medalla.webp" width="900" height="900"/><g clip-path="url(#mCl)"><rect class="br" x="0" y="-100" width="300" height="1100" fill="url(#mBr)" style="mix-blend-mode:screen"/></g><circle cx="450" cy="450" r="447" fill="none" stroke="url(#mAro)" stroke-width="5"/></g></svg>';""")
r("""<div class="caja"><div class="giro">' + canto + '<img class="cara" src="' + I + 'medalla.webp" alt=""><div class="brillo"></div><div class="sol"></div></div></div>""",
  """<div class="caja">' + moneda + '<div class="sol"></div></div>""")
r("visible(med, 25, 33.5);","visible(med, 25, 33.25);")
r("tl.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, 29.5);",
  "tl.fromTo(fondo, { opacity: 0 }, { opacity: 1, duration: .25, immediateRender: false }, 29.5); tl.set(fondo, { visibility: 'hidden' }, 33.25);")
r("visible(fondo, 29.5, DUR);","visible(fondo, 29.5, 33.25);")
r("tl.fromTo('#med .cara, #med .canto', { opacity: 0 }","tl.fromTo('#med .moneda', { opacity: 0 }")
# giro (función pura de t)
r("tl.fromTo('#med .giro', { rotationY: 0 }, { rotationY: -24, duration: 1.4, ease: 'power2.inOut', immediateRender: false }, 26);\n  tl.to('#med .giro', { rotationY: 17, duration: 2.1, ease: 'sine.inOut' }, 27.4);\n  tl.fromTo('#med .brillo', { backgroundPosition: '180% 0%' }, { backgroundPosition: '-80% 0%', duration: 1.8, ease: 'power1.inOut', immediateRender: false }, 26.4);\n  ","")
r("tl.to('#med .giro', { rotationY: 0, duration: .9, ease: 'power3.inOut' }, 29.5);\n  ","")
r("tl.to('#med .cara', { filter: 'brightness(.82)', duration: 1 }, 29.6);","tl.to('#med .moneda', { filter: 'brightness(.92)', duration: 1 }, 29.6);")
r("L.golpe('#med', 26.05, 10);","""L.golpe('#med', 26.05, 10);
  // grados en Y: a los 30,25 s muestra el canto a ~26°
  var GIRO = [[25, 0], [26, 0], [27.3, -16], [28.6, 6], [29.5, 3], [30.2, 27], [31.6, 24], [32.4, 18], [33.3, 6]];
  function giro(t) { var i = 0; while (i < GIRO.length - 2 && t > GIRO[i + 1][0]) i++; var a = GIRO[i], b = GIRO[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u); }
  var mo = med.querySelector('.moneda'), mC = mo.querySelector('.canto'), mE = mo.querySelector('.estrias'), mF = mo.querySelector('.filo'), mFr = mo.querySelector('.frente'), mBr = mo.querySelector('.br');
  function medalla(t) {
    var a = giro(t) * Math.PI / 180, k = Math.cos(a), h = Math.sin(a) * 56, R = 449, rx = R * k, xf = 450 + h, xb = 450 - h, s = h >= 0 ? 0 : 1;
    // silueta extruida: semielipse de atrás + banda + semielipse de adelante
    mC.setAttribute('d', 'M' + xb + ' ' + (450 - R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xb + ' ' + (450 + R) + 'L' + xf + ' ' + (450 + R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xf + ' ' + (450 - R) + 'Z');
    var e = ''; for (var g = -84; g <= 84; g += 2.4) { var q = g * Math.PI / 180, x = (h >= 0 ? -1 : 1) * rx * Math.cos(q), y = 450 + R * Math.sin(q); e += 'M' + (xb + x) + ' ' + y + 'L' + (xf + x) + ' ' + y; }
    mE.setAttribute('d', e);
    mF.setAttribute('d', 'M' + xb + ' ' + (450 - R) + 'A' + rx + ' ' + R + ' 0 0 ' + s + ' ' + xb + ' ' + (450 + R));
    mFr.setAttribute('transform', 'translate(' + xf + ' 450) scale(' + k + ' 1) translate(-450 -450)');
    mBr.setAttribute('transform', 'translate(' + (-420 + 620 + (giro(t) - 4) * 24) + ' 0) skewX(-14)');
  }
  corre(25, 33.3, medalla); medalla(25);""")
r("tl.to('#med .aura', { opacity: .55, y: -210, duration: 1 }, 29.5);","""tl.to('#med .aura', { opacity: .55, y: -210, duration: 1 }, 29.5);
  // match-cut al farol: la medalla se cierra sobre la llama y corta
  tl.to('#med .caja', { y: -506, scale: .22, duration: .17, ease: 'power3.in' }, 33.08);
  tl.to('#med .rayos, #med .aura, #med .polvo, #tramo', { opacity: 0, duration: .15 }, 33.1);""")
r("visible(tramo, 29.5, 33.5);","visible(tramo, 29.5, 33.25);")

# cierre: el farol ahora es 3D en el lienzo
r("""    '<svg class="hilo" viewBox="0 0 1080 1920"><path class="h" pathLength="1000" d="M-30 1500 C 170 1505, 320 1446, 540 1446"/></svg>' +
    '<div class="farol"><div class="halo"></div><img class="off" src="' + I + 'farol-off.webp" alt=""><img class="on" src="' + I + 'farol-on.webp" alt=""></div>' +
""","")
r("visible(fin, 33.5, DUR);","visible(fin, 33.25, DUR);")
bloque("tl.fromTo('#fin .farol', { opacity: 0, scale: 1.08","L.entra(fin.querySelector('.frase'), 34);","")
bloque("tl.fromTo('#fin .on, #fin .halo'","tl.fromTo('#fin .punto', { opacity: 0, x: 0","")
r("tl.to('#fin .h', { strokeDashoffset: -1000, duration: .7, ease: 'power2.in' }, 35.0);\n  tl.to('#fin .farol', { opacity: 0, filter: 'blur(10px)', duration: .55 }, 35.15);\n  ","")
r("immediateRender: false }, 33.5);\n\n  /* ---------- rótulos","immediateRender: false }, 33.25);\n\n  /* ---------- rótulos")

r("['AMANECER', 'MUTIANYU', 11.1, 25], ['LA GRAN MURALLA', 'TU MEDALLA', 25.3, 33.5]","['AMANECER', 'TU CIUDAD', 11.1, 12.45], ['AMANECER', 'MUTIANYU', 12.45, 25], ['LA GRAN MURALLA', 'TU MEDALLA', 25.3, 33.25]")
r("[112, ['La Gran Muralla,'","[134, ['<em>Amanece</em>', 'en tu barrio.'], 11.05, 12.45, 280],\n    [112, ['La Gran Muralla,'")
r("[7, 11, 29.5, 33.5].forEach(function (t) { L.fuga(t - .12); L.destello(t === 11 ? 1110 : 960, t - .04, .9, t !== 11); L.paso(t, .45); });",
  "[7, 11, 29.5].forEach(function (t) { L.fuga(t - .12); if (t !== 11) L.destello(960, t - .04, .9, true); L.paso(t, .45); });\n  L.paso(33.25, .4);")
r("L.destello(1030, 11.9, 1); L.paso(13.45, .18);","L.paso(12.45, .62); L.paso(13.45, .18);")
open(p,'w',encoding='utf-8').write(s)

p='compositions/reel.css'; s=open(p,encoding='utf-8').read()
a=s.index('#med .cara, #med .canto {'); b=s.index('#med .sol {',a)
s=s[:a]+"#med .moneda { position: absolute; left: 0; top: 0; width: 900px; height: 900px; overflow: visible; opacity: 0; shape-rendering: geometricPrecision; }\n"+s[b:]
a=s.index('.farol { position'); b=s.index('.punto {',a); s=s[:a]+s[b:]
r("#app .cinta, #fin .hilo, #tramo svg","#app .cinta, #tramo svg"); r(".c1, .h, .g1, .g2",".c1, .g1, .g2")
r(".h { stroke-width: 9; filter: drop-shadow(0 0 16px rgba(255,59,31,.9)); }\n","")
r(".mapa .calles path { stroke: #33363c; stroke-width: 9; fill: none; }",""".mapa .calles path { stroke: #3d414a; stroke-width: 6; fill: none; stroke-linejoin: round; stroke-linecap: round; }
.mapa .aven { stroke: #5a606c; stroke-width: 11; fill: none; stroke-linejoin: round; stroke-linecap: round; }
.mapa .verde { fill: #1f3326; }
.mapa u { position: absolute; right: 16px; bottom: 10px; text-decoration: none; font-size: 17px; color: #c4c4c1; background: rgba(10,10,11,.8); border-radius: 12px; padding: 3px 10px; }""")
s+="""
/* Degradado detrás de los titulares de la Muralla: contraste del rojo */
#velo { position: absolute; left: 0; top: 0; width: 1080px; height: 860px; visibility: hidden; background: linear-gradient(180deg, rgba(9,8,14,.66) 0, rgba(9,8,14,.66) 520px, rgba(9,8,14,.34) 660px, rgba(9,8,14,0) 100%); }
#fin .frase { text-shadow: 0 4px 24px rgba(3,4,10,.95); }
"""
open(p,'w',encoding='utf-8').write(s)
p='index.html'; s=open(p,encoding='utf-8').read(); a='<script src="compositions/reel.js"></script>'; assert a in s
open(p,'w',encoding='utf-8').write(s.replace(a,'<script src="compositions/img/mapa.js"></script>\n'+a))
p='portada/portada.html'; s=open(p,encoding='utf-8').read(); a='rgba(255,59,31,.34)'; assert a in s
open(p,'w',encoding='utf-8').write(s.replace(a,'rgba(255,59,31,.17)'))
